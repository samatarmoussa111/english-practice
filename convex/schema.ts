import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

import {
  descriptionChange,
  noteItem,
  status,
  translationCorrection,
  translationStatus,
  writingChange,
} from "./validators"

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
  })
    .index("by_status", ["status"])
    .index("by_picture", ["picture.slug"]),

  // Un writing : texte original (anglais + français), puis la correction
  // faite par Claude dans une conversation, puis les notes de l'utilisateur.
  writings: defineTable({
    subject: v.string(),
    original: v.string(),
    status,
    finalText: v.optional(v.string()),
    changes: v.optional(v.array(writingChange)),
    correctedAt: v.optional(v.number()),
    // Liste de notes, dans l'ordre d'ajout : corrections retenues
    // (position dans `changes`) et notes personnelles
    noteItems: v.optional(v.array(noteItem)),
    // Anciens formats, convertis en noteItems par notes:migrate
    savedChanges: v.optional(v.array(v.number())),
    notes: v.string(),
  })
    .index("by_status", ["status"])
    .index("by_subject", ["subject"]),

  // Shadowing : catégories de situations → leçons → phrases à répéter.
  // Source : data/shadowing/<catégorie>.json (importé par seed:run)
  shadowCategories: defineTable({
    slug: v.string(),
    title: v.string(),
    description: v.string(),
    order: v.number(),
    // Les personnages qui reviennent dans les scènes de la catégorie ;
    // chacun garde toujours la même voix (voice = numéro, pitch = hauteur)
    characters: v.optional(
      v.array(
        v.object({
          name: v.string(),
          role: v.string(),
          description: v.string(),
          gender: v.optional(v.union(v.literal("male"), v.literal("female"))),
          voice: v.number(),
          pitch: v.number(),
        })
      )
    ),
  }).index("by_slug", ["slug"]),

  // Shadowing en scènes : situation → dialogue → autres façons de le dire →
  // language takeaway → répétition réplique par réplique
  shadowScenes: defineTable({
    categoryId: v.id("shadowCategories"),
    slug: v.string(),
    title: v.string(),
    order: v.number(),
    scene: v.string(),
    dialogue: v.array(
      v.union(
        v.object({ type: v.literal("action"), text: v.string() }),
        v.object({
          type: v.literal("line"),
          speaker: v.string(),
          text: v.string(),
          alternatives: v.array(v.string()),
        })
      )
    ),
    takeaway: v.array(
      v.object({
        kind: v.union(
          v.literal("object"),
          v.literal("adjective"),
          v.literal("phrasal"),
          v.literal("expression"),
          v.literal("grammar")
        ),
        text: v.string(),
        explanation: v.string(),
        example: v.optional(v.string()),
      })
    ),
  }).index("by_category_and_slug", ["categoryId", "slug"]),

  // Progression : positions des répliques répétées (parmi les répliques seules)
  shadowSceneProgress: defineTable({
    sceneId: v.id("shadowScenes"),
    done: v.array(v.number()),
    hard: v.array(v.number()),
    completedAt: v.optional(v.number()),
  }).index("by_scene", ["sceneId"]),

  // Daily translation : une phrase française à traduire en anglais
  translations: defineTable({
    french: v.string(),
    source: v.union(v.literal("me"), v.literal("claude")),
    status: translationStatus,
    translation: v.optional(v.string()),
    submittedAt: v.optional(v.number()),
    correctedAt: v.optional(v.number()),
    correction: v.optional(translationCorrection),
  })
    .index("by_status", ["status"])
    .index("by_status_and_corrected", ["status", "correctedAt"]),
})
