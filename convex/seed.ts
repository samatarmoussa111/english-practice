import { internalMutation } from "./_generated/server"
import kitchen from "../data/vocab/kitchen.json"
import subjects from "../data/writing/subjects.json"
import pictures from "../data/pictures/pictures.json"
import atHome from "../data/shadowing/at-home.json"
import atSchool from "../data/shadowing/at-school.json"

// Catégories de shadowing. Ajouter une catégorie ici.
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

    // Shadowing : catégories et leçons mises à jour ou ajoutées
    let lessons = 0
    for (const c of SHADOWING) {
      const category = {
        slug: c.slug,
        title: c.title,
        description: c.description,
        order: c.order,
      }
      const old = await ctx.db
        .query("shadowCategories")
        .withIndex("by_slug", (q) => q.eq("slug", c.slug))
        .unique()
      const categoryId = old
        ? old._id
        : await ctx.db.insert("shadowCategories", category)
      if (old) await ctx.db.replace(old._id, category)
      for (const [order, l] of c.lessons.entries()) {
        const lesson = {
          categoryId,
          slug: l.slug,
          title: l.title,
          description: l.description,
          order,
          sentences: l.sentences.map((s) => ({
            speaker: s.speaker,
            text: s.text,
            notes: s.notes.map((n) => ({
              kind: n.kind as "object" | "phrasal" | "chunk",
              text: n.text,
              explanation: n.explanation,
            })),
          })),
        }
        const oldLesson = await ctx.db
          .query("shadowLessons")
          .withIndex("by_category_and_slug", (q) =>
            q.eq("categoryId", categoryId).eq("slug", l.slug)
          )
          .unique()
        if (oldLesson) await ctx.db.replace(oldLesson._id, lesson)
        else await ctx.db.insert("shadowLessons", lesson)
        lessons++
      }
    }

    return `${THEMES.length} thème(s) importé(s), ${added} sujet(s) ajouté(s), ${pictures.length} photo(s), ${SHADOWING.length} catégorie(s) de shadowing (${lessons} leçons)`
  },
})
