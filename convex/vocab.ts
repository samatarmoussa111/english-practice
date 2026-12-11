import { v } from "convex/values"
import { query } from "./_generated/server"

export const listThemes = query({
  args: {},
  handler: async (ctx) => {
    const themes = await ctx.db.query("themes").take(100)
    themes.sort((a, b) => a.order - b.order)
    return await Promise.all(
      themes.map(async (theme) => {
        const words = await ctx.db
          .query("words")
          .withIndex("by_theme_and_slug", (q) => q.eq("themeId", theme._id))
          .take(100)
        return {
          slug: theme.slug,
          title: theme.title,
          wordCount: words.length,
          cover: words[0]?.image ?? null,
        }
      })
    )
  },
})

export const getTheme = query({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const theme = await ctx.db
      .query("themes")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique()
    if (!theme) return null
    const words = await ctx.db
      .query("words")
      .withIndex("by_theme_and_slug", (q) => q.eq("themeId", theme._id))
      .take(100)
    return {
      slug: theme.slug,
      title: theme.title,
      words: words.map((w) => ({
        slug: w.slug,
        word: w.word,
        definition: w.definition,
        examples: w.examples,
        image: w.image,
      })),
    }
  },
})
