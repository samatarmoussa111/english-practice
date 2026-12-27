import { v } from "convex/values"

// Validateurs partagés par les writings et les descriptions de photo

const changeFields = {
  original: v.string(),
  corrected: v.string(),
  explanation: v.string(),
}

// Writing : 3 couches de correction
export const writingChange = v.object({
  type: v.union(
    v.literal("translation"),
    v.literal("mistake"),
    v.literal("natural")
  ),
  ...changeFields,
})

// Description de photo : les 3 couches + les détails non décrits
export const descriptionChange = v.object({
  type: v.union(
    v.literal("translation"),
    v.literal("mistake"),
    v.literal("natural"),
    v.literal("detail")
  ),
  ...changeFields,
})

// Notes, dans l'ordre d'ajout : corrections retenues (position dans
// `changes`) et notes personnelles
export const noteItem = v.union(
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

export const status = v.union(v.literal("pending"), v.literal("corrected"))

// ---- Daily translation ----

export const translationStatus = v.union(
  v.literal("queued"), // ajoutée par l'utilisateur, entre dans New à minuit
  v.literal("new"), // à traduire
  v.literal("pending"), // traduite, en attente de correction
  v.literal("corrected")
)

// Correction d'une phrase traduite, entièrement en anglais
export const translationCorrection = v.object({
  perfect: v.boolean(),
  finalText: v.string(),
  challenge: v.object({ title: v.string(), explanation: v.string() }),
  changes: v.array(
    v.object({
      type: v.union(
        v.literal("translation"),
        v.literal("mistake"),
        v.literal("natural")
      ),
      original: v.string(),
      corrected: v.string(),
      explanation: v.string(),
    })
  ),
  // Autres façons naturelles de dire un passage, seulement si elles existent
  alternatives: v.array(
    v.object({
      part: v.string(),
      options: v.array(
        v.object({ text: v.string(), note: v.optional(v.string()) })
      ),
    })
  ),
  // Ce qu'un bon prof ferait remarquer (seulement si c'est utile)
  worthKnowing: v.array(
    v.object({
      title: v.string(),
      explanation: v.string(),
      examples: v.optional(v.array(v.string())),
    })
  ),
  score: v.object({
    meaning: v.number(),
    grammar: v.number(),
    natural: v.number(),
  }),
})

// ---- Grammar use : final conversations ----

// Une réplique : l'autre personne parle, ou c'est à l'utilisateur de répondre
export const conversationLine = v.union(
  v.object({ speaker: v.literal("them"), text: v.string() }),
  v.object({ speaker: v.literal("you"), hint: v.optional(v.string()) })
)

export const conversationStatus = v.union(
  v.literal("open"), // écrite par Claude, à remplir
  v.literal("pending"), // réponses envoyées, en attente de correction
  v.literal("corrected")
)

// Une correction par réponse (dans l'ordre des répliques "you"),
// + les takeaways bien réutilisés
export const conversationCorrection = v.object({
  answers: v.array(
    v.object({
      finalText: v.string(),
      changes: v.array(writingChange),
    })
  ),
  takeawaysUsed: v.array(v.string()),
})

// ---- My catches ----

export const catchStatus = v.union(v.literal("pending"), v.literal("ready"))

// Fiche d'une expression entendue, en anglais sauf `french`
export const catchCard = v.object({
  title: v.string(), // la forme à retenir : "might as well + verb"
  meaning: v.string(),
  build: v.optional(v.string()), // inutile pour un simple mot
  situations: v.array(
    v.object({
      title: v.string(),
      context: v.string(),
      example: v.string(),
    })
  ),
  goodToKnow: v.optional(v.string()), // seulement s'il y a quelque chose à dire
  // Équivalent naturel, ou traduction si elle est presque mot à mot (direct)
  french: v.object({
    equivalent: v.string(),
    direct: v.boolean(),
    examples: v.array(v.object({ english: v.string(), french: v.string() })),
  }),
})
