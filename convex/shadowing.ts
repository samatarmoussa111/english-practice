import { v } from "convex/values"
import { mutation, query } from "./_generated/server"
import type { QueryCtx } from "./_generated/server"
import type { Id } from "./_generated/dataModel"

// Shadowing : écouter une phrase, la répéter, passer à la suivante.

async function getProgress(ctx: QueryCtx, lessonId: Id<"shadowLessons">) {
  return await ctx.db
    .query("shadowProgress")
    .withIndex("by_lesson", (q) => q.eq("lessonId", lessonId))
    .unique()
}

async function lessonsOf(ctx: QueryCtx, categoryId: Id<"shadowCategories">) {
  const lessons = await ctx.db
    .query("shadowLessons")
    .withIndex("by_category_and_slug", (q) => q.eq("categoryId", categoryId))
    .take(100)
  return lessons.sort((a, b) => a.order - b.order)
}

export const listCategories = query({
  args: {},
  handler: async (ctx) => {
    const categories = await ctx.db.query("shadowCategories").take(100)
    categories.sort((a, b) => a.order - b.order)
    return await Promise.all(
      categories.map(async (c) => {
        const lessons = await lessonsOf(ctx, c._id)
        let completed = 0
        let sentences = 0
        for (const l of lessons) {
          sentences += l.sentences.length
          const progress = await getProgress(ctx, l._id)
          if (progress?.completedAt) completed++
        }
        return {
          slug: c.slug,
          title: c.title,
          description: c.description,
          lessonCount: lessons.length,
          completed,
          sentences,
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
    const lessons = await lessonsOf(ctx, category._id)
    return {
      slug: category.slug,
      title: category.title,
      description: category.description,
      lessons: await Promise.all(
        lessons.map(async (l) => {
          const progress = await getProgress(ctx, l._id)
          return {
            slug: l.slug,
            title: l.title,
            description: l.description,
            sentenceCount: l.sentences.length,
            doneCount: progress?.done.length ?? 0,
            hardCount: progress?.hard.length ?? 0,
            completed: !!progress?.completedAt,
          }
        })
      ),
    }
  },
})

export const getLesson = query({
  args: { category: v.string(), lesson: v.string() },
  handler: async (ctx, args) => {
    const category = await ctx.db
      .query("shadowCategories")
      .withIndex("by_slug", (q) => q.eq("slug", args.category))
      .unique()
    if (!category) return null
    const lessons = await lessonsOf(ctx, category._id)
    const index = lessons.findIndex((l) => l.slug === args.lesson)
    if (index < 0) return null
    const lesson = lessons[index]
    const progress = await getProgress(ctx, lesson._id)
    return {
      _id: lesson._id,
      title: lesson.title,
      description: lesson.description,
      sentences: lesson.sentences,
      category: { slug: category.slug, title: category.title },
      next: lessons[index + 1]
        ? { slug: lessons[index + 1].slug, title: lessons[index + 1].title }
        : null,
      done: progress?.done ?? [],
      hard: progress?.hard ?? [],
    }
  },
})

// Marque une phrase comme répétée ; la leçon est terminée quand toutes le sont
export const markDone = mutation({
  args: { lessonId: v.id("shadowLessons"), index: v.number() },
  handler: async (ctx, { lessonId, index }) => {
    const lesson = await ctx.db.get(lessonId)
    if (!lesson || index < 0 || index >= lesson.sentences.length) {
      throw new Error("Sentence not found.")
    }
    const progress = await getProgress(ctx, lessonId)
    const done = progress?.done ?? []
    if (done.includes(index)) return
    const next = [...done, index]
    const completedAt =
      next.length >= lesson.sentences.length
        ? (progress?.completedAt ?? Date.now())
        : progress?.completedAt
    if (progress) await ctx.db.patch(progress._id, { done: next, completedAt })
    else
      await ctx.db.insert("shadowProgress", {
        lessonId,
        done: next,
        hard: [],
        completedAt,
      })
  },
})

// Ajoute ou retire une phrase de la liste « difficile, à revoir »
export const toggleHard = mutation({
  args: { lessonId: v.id("shadowLessons"), index: v.number() },
  handler: async (ctx, { lessonId, index }) => {
    const lesson = await ctx.db.get(lessonId)
    if (!lesson || index < 0 || index >= lesson.sentences.length) {
      throw new Error("Sentence not found.")
    }
    const progress = await getProgress(ctx, lessonId)
    const hard = progress?.hard ?? []
    const next = hard.includes(index)
      ? hard.filter((i) => i !== index)
      : [...hard, index]
    if (progress) await ctx.db.patch(progress._id, { hard: next })
    else
      await ctx.db.insert("shadowProgress", { lessonId, done: [], hard: next })
  },
})
