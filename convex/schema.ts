import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  // Un thème = une liste de 20 objets (cuisine, salle de classe…)
  themes: defineTable({
    slug: v.string(),
    title: v.string(),
    order: v.number(),
  }).index("by_slug", ["slug"]),

  // Un mot = une carte : image → mot → définition → exemples
  words: defineTable({
    themeId: v.id("themes"),
    slug: v.string(),
    word: v.string(),
    definition: v.string(),
    examples: v.array(v.string()),
    image: v.string(),
    imageSource: v.string(),
  }).index("by_theme_and_slug", ["themeId", "slug"]),
})
