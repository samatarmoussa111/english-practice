import { internalMutation } from "./_generated/server"
import kitchen from "../data/vocab/kitchen.json"
import subjects from "../data/writing/subjects.json"
import pictures from "../data/pictures/pictures.json"
import atHome from "../data/shadowing/at-home.json"
import atSchool from "../data/shadowing/at-school.json"
import characters from "../data/shadowing/characters.json"

// Catégories de shadowing. Ajouter une catégorie ici.
// Les personnages (data/shadowing/characters.json) disent dans quelles
// catégories ils apparaissent.
const SHADOWING = [atHome, atSchool]

// Source des données : les fichiers de data/vocab/. Ajouter un thème ici.
const THEMES = [kitchen]

// Lancer avec : npx convex run seed:run   (ajouter --prod pour la production)
// Met à jour les thèmes et les mots existants, ajoute les nouveaux.
export const run = internalMutation({
  args: {},
  handler: async (ctx) => {
    for (const [order, theme] of THEMES.entries()) {
      const existing = await ctx.db
        .query("themes")
        .withIndex("by_slug", (q) => q.eq("slug", theme.slug))
        .unique()
      const themeId = existing
        ? existing._id
        : await ctx.db.insert("themes", {
            slug: theme.slug,
            title: theme.title,
            order,
          })
      if (existing) await ctx.db.patch(themeId, { title: theme.title, order })

      for (const w of theme.words) {
        const doc = {
          themeId,
          slug: w.slug,
          word: w.word,
          definition: w.definition,
          examples: w.examples,
          image: w.image,
          imageSource: w.imageSource,
        }
        const old = await ctx.db
          .query("words")
          .withIndex("by_theme_and_slug", (q) =>
            q.eq("themeId", themeId).eq("slug", w.slug)
          )
          .unique()
        if (old) await ctx.db.replace(old._id, doc)
        else await ctx.db.insert("words", doc)
      }
    }
    // Sujets de writing : on ajoute seulement ceux qui n'existent pas encore
    let added = 0
    for (const subject of subjects) {
      const exists = await ctx.db
        .query("subjects")
        .withIndex("by_text", (q) => q.eq("text", subject.text))
        .unique()
      if (!exists) {
        await ctx.db.insert("subjects", subject)
        added++
      }
    }

    // Photos à décrire : mises à jour ou ajoutées
    for (const picture of pictures) {
      const old = await ctx.db
        .query("pictures")
        .withIndex("by_slug", (q) => q.eq("slug", picture.slug))
        .unique()
      if (old) await ctx.db.replace(old._id, picture)
      else await ctx.db.insert("pictures", picture)
    }

    // Shadowing : catégories et scènes mises à jour ou ajoutées ;
    // une scène retirée du fichier est supprimée avec sa progression
    let sceneCount = 0
    for (const c of SHADOWING) {
      const category = {
        slug: c.slug,
        title: c.title,
        description: c.description,
        order: c.order,
        characters: characters
          .filter((ch) => ch.categories.includes(c.slug))
          .map((ch) => ({
            name: ch.name,
            role: ch.role,
            description: ch.description,
            gender: ch.gender as "male" | "female",
            voice: ch.voice,
            pitch: ch.pitch,
          })),
      }
      const old = await ctx.db
        .query("shadowCategories")
        .withIndex("by_slug", (q) => q.eq("slug", c.slug))
        .unique()
      const categoryId = old
        ? old._id
        : await ctx.db.insert("shadowCategories", category)
      if (old) await ctx.db.replace(old._id, category)

      const slugs = c.scenes.map((sc) => sc.slug)
      const existing = await ctx.db
        .query("shadowScenes")
        .withIndex("by_category_and_slug", (q) =>
          q.eq("categoryId", categoryId)
        )
        .take(500)
      for (const e of existing) {
        if (slugs.includes(e.slug)) continue
        const progress = await ctx.db
          .query("shadowSceneProgress")
          .withIndex("by_scene", (q) => q.eq("sceneId", e._id))
          .take(10)
        for (const p of progress) await ctx.db.delete(p._id)
        await ctx.db.delete(e._id)
      }

      for (const [order, sc] of c.scenes.entries()) {
        const doc = {
          categoryId,
          slug: sc.slug,
          title: sc.title,
          order,
          scene: sc.scene,
          dialogue: sc.dialogue.map((d) =>
            d.type === "action"
              ? { type: "action" as const, text: d.text }
              : {
                  type: "line" as const,
                  speaker: d.speaker ?? "",
                  text: d.text,
                  alternatives: d.alternatives ?? [],
                }
          ),
          takeaway: sc.takeaway.map((t) => ({
            kind: t.kind as
              "object" | "adjective" | "phrasal" | "expression" | "grammar",
            text: t.text,
            explanation: t.explanation,
            ...(t.example ? { example: t.example } : {}),
          })),
        }
        const oldScene = existing.find((e) => e.slug === sc.slug)
        if (oldScene) await ctx.db.replace(oldScene._id, doc)
        else await ctx.db.insert("shadowScenes", doc)
        sceneCount++
      }
    }

    return `${THEMES.length} thème(s) importé(s), ${added} sujet(s) ajouté(s), ${pictures.length} photo(s), ${SHADOWING.length} catégorie(s) de shadowing (${sceneCount} scènes)`
  },
})
