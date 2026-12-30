import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

import {
  bookBlock,
  bookNote,
  bookRequest,
  catchCard,
  catchSource,
  catchStatus,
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

  // My catches : phrase, mot ou structure entendu(e) par l'utilisateur,
  // puis la fiche écrite par Claude
  catches: defineTable({
    text: v.string(),
    note: v.optional(v.string()),
    // Présent si l'expression a été sélectionnée dans une story
    source: v.optional(catchSource),
    status: catchStatus,
    card: v.optional(catchCard),
    readyAt: v.optional(v.number()),
  }).index("by_status", ["status"]),

  // Learn English with books : protégé par un code (voir convex/books.ts)
  books: defineTable({
    slug: v.string(),
    title: v.string(),
    author: v.string(),
  }).index("by_slug", ["slug"]),

  bookPages: defineTable({
    bookId: v.id("books"),
    number: v.number(),
    blocks: v.array(bookBlock),
    notes: v.array(bookNote),
    // Choisis par l'utilisateur, à expliquer par Claude
    requests: v.optional(v.array(bookRequest)),
    // Retirés par l'utilisateur : ne plus les proposer
    removed: v.optional(v.array(bookNote)),
  }).index("by_book_and_number", ["bookId", "number"]),
})
