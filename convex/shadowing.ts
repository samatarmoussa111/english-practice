import { v } from "convex/values"
import { internalMutation, mutation, query } from "./_generated/server"
import type { QueryCtx } from "./_generated/server"
import type { Doc, Id } from "./_generated/dataModel"

// Shadowing en scènes : lire la scène, voir d'autres façons de dire chaque
// réplique, le language takeaway, puis répéter le dialogue réplique par réplique.

async function getProgress(ctx: QueryCtx, sceneId: Id<"shadowScenes">) {
  return await ctx.db
    .query("shadowSceneProgress")
    .withIndex("by_scene", (q) => q.eq("sceneId", sceneId))
    .unique()
}

async function scenesOf(ctx: QueryCtx, categoryId: Id<"shadowCategories">) {
  const scenes = await ctx.db
    .query("shadowScenes")
    .withIndex("by_category_and_slug", (q) => q.eq("categoryId", categoryId))
    .take(100)
  return scenes.sort((a, b) => a.order - b.order)
}

function lineCount(scene: Doc<"shadowScenes">) {
  return scene.dialogue.filter((d) => d.type === "line").length
}

export const listCategories = query({
  args: {},
  handler: async (ctx) => {
    const categories = await ctx.db.query("shadowCategories").take(100)
    categories.sort((a, b) => a.order - b.order)
    return await Promise.all(
      categories.map(async (c) => {
        const scenes = await scenesOf(ctx, c._id)
        let completed = 0
        for (const sc of scenes) {
          if ((await getProgress(ctx, sc._id))?.completedAt) completed++
        }
        return {
          slug: c.slug,
          title: c.title,
          description: c.description,
          sceneCount: scenes.length,
          completed,
        }
      })
    )
  },
})

export const getCategory = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const category = await ctx.db
      .query("shadowCategories")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique()
    if (!category) return null
    const scenes = await scenesOf(ctx, category._id)
    return {
      slug: category.slug,
      title: category.title,
      description: category.description,
      scenes: await Promise.all(
        scenes.map(async (sc) => {
          const progress = await getProgress(ctx, sc._id)
          return {
            slug: sc.slug,
            title: sc.title,
            scene: sc.scene,
            lineCount: lineCount(sc),
            doneCount: progress?.done.length ?? 0,
            hardCount: progress?.hard.length ?? 0,
            completed: !!progress?.completedAt,
          }
        })
      ),
    }
  },
})

export const getScene = query({
  args: { category: v.string(), scene: v.string() },
  handler: async (ctx, args) => {
    const category = await ctx.db
      .query("shadowCategories")
      .withIndex("by_slug", (q) => q.eq("slug", args.category))
      .unique()
    if (!category) return null
    const scenes = await scenesOf(ctx, category._id)
    const index = scenes.findIndex((s) => s.slug === args.scene)
    if (index < 0) return null
    const scene = scenes[index]
    const progress = await getProgress(ctx, scene._id)
    const next = scenes[index + 1]
    return {
      _id: scene._id,
      title: scene.title,
      scene: scene.scene,
      dialogue: scene.dialogue,
      takeaway: scene.takeaway,
      category: { slug: category.slug, title: category.title },
      next: next ? { slug: next.slug, title: next.title } : null,
      done: progress?.done ?? [],
      hard: progress?.hard ?? [],
    }
  },
})

// Marque une réplique comme répétée ; la scène est terminée quand toutes le sont
export const markDone = mutation({
  args: { sceneId: v.id("shadowScenes"), index: v.number() },
  handler: async (ctx, { sceneId, index }) => {
    const scene = await ctx.db.get(sceneId)
    const total = scene ? lineCount(scene) : 0
    if (!scene || index < 0 || index >= total) {
      throw new Error("Line not found.")
    }
    const progress = await getProgress(ctx, sceneId)
    const done = progress?.done ?? []
    if (done.includes(index)) return
    const next = [...done, index]
    const completedAt =
      next.length >= total
        ? (progress?.completedAt ?? Date.now())
        : progress?.completedAt
    if (progress) await ctx.db.patch(progress._id, { done: next, completedAt })
    else
      await ctx.db.insert("shadowSceneProgress", {
        sceneId,
        done: next,
        hard: [],
        completedAt,
      })
  },
})

// Ajoute ou retire une réplique de la liste « difficile, à revoir »
export const toggleHard = mutation({
  args: { sceneId: v.id("shadowScenes"), index: v.number() },
  handler: async (ctx, { sceneId, index }) => {
    const scene = await ctx.db.get(sceneId)
    if (!scene || index < 0 || index >= lineCount(scene)) {
      throw new Error("Line not found.")
    }
    const progress = await getProgress(ctx, sceneId)
    const hard = progress?.hard ?? []
    const next = hard.includes(index)
      ? hard.filter((i) => i !== index)
      : [...hard, index]
    if (progress) await ctx.db.patch(progress._id, { hard: next })
    else
      await ctx.db.insert("shadowSceneProgress", {
        sceneId,
        done: [],
        hard: next,
      })
  },
})

// Supprime l'ancien format (leçons de phrases isolées). À lancer une fois :
// npx convex run shadowing:dropOldLessons [--prod]
export const dropOldLessons = internalMutation({
  args: {},
  handler: async (ctx) => {
    let removed = 0
    for (const p of await ctx.db.query("shadowProgress").take(500)) {
      await ctx.db.delete(p._id)
      removed++
    }
    for (const l of await ctx.db.query("shadowLessons").take(500)) {
      await ctx.db.delete(l._id)
      removed++
    }
    return `${removed} ancien(s) document(s) supprimé(s)`
  },
})
