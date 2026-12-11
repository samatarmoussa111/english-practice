import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

import { descriptionChange, noteItem, status } from "./validators"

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

  // Banque de sujets pour le bouton « Generate writing subject »
  subjects: defineTable({
    text: v.string(),
    category: v.string(),
  }).index("by_text", ["text"]),

  // Photos à décrire (page Describe a picture), source : data/pictures/
  pictures: defineTable({
    slug: v.string(),
    title: v.string(),
    image: v.string(),
    imageSource: v.string(),
  }).index("by_slug", ["slug"]),

  // Description de photo (page Describe a picture), séparée des writings
  descriptions: defineTable({
    picture: v.object({
      slug: v.string(),
      title: v.string(),
      image: v.string(),
    }),
    original: v.string(),
    status,
    finalText: v.optional(v.string()),
    changes: v.optional(v.array(descriptionChange)),
    correctedAt: v.optional(v.number()),
    noteItems: v.optional(v.array(noteItem)),
  }).index("by_status", ["status"]),

  // Un writing : texte original (anglais + français), puis la correction
  // faite par Claude dans une conversation, puis les notes de l'utilisateur.
  writings: defineTable({
    subject: v.string(),
    // Présent si c'est une description de photo (page Describe a picture)
    picture: v.optional(
      v.object({ slug: v.string(), title: v.string(), image: v.string() })
    ),
    original: v.string(),
    status: v.union(v.literal("pending"), v.literal("corrected")),
    finalText: v.optional(v.string()),
    changes: v.optional(
      v.array(
        v.object({
          type: v.union(
            v.literal("translation"),
            v.literal("mistake"),
            v.literal("natural"),
            v.literal("detail")
          ),
          original: v.string(),
          corrected: v.string(),
          explanation: v.string(),
        })
      )
    ),
    correctedAt: v.optional(v.number()),
    // Liste de notes, dans l'ordre d'ajout : corrections retenues
    // (position dans `changes`) et notes personnelles
    noteItems: v.optional(
      v.array(
        v.union(
          v.object({
            kind: v.literal("change"),
            index: v.number(),
            addedAt: v.number(),
          }),
          v.object({
            kind: v.literal("personal"),
            text: v.string(),
            addedAt: v.number(),
          })
        )
      )
    ),
    // Anciens formats, convertis en noteItems par notes:migrate
    savedChanges: v.optional(v.array(v.number())),
    notes: v.string(),
  }).index("by_status", ["status"]),
})
