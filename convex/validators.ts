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
