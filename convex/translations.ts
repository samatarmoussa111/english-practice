import { v } from "convex/values"
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server"
import { translationCorrection } from "./validators"

// Daily translation : la liste « New » contient toujours 5 phrases (à traduire
// ou en attente de correction). À minuit, Claude corrige les phrases envoyées,
// puis complète New jusqu'à 5 : d'abord les phrases ajoutées par l'utilisateur,
// ensuite des phrases qu'il génère.

const NEW_COUNT = 5
const MAX_LENGTH = 1_000

// ---- Utilisé par le site ----

export const listNew = query({
  args: {},
  handler: async (ctx) => {
    const fresh = await ctx.db
      .query("translations")
      .withIndex("by_status", (q) => q.eq("status", "new"))
      .take(50)
    const pending = await ctx.db
      .query("translations")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(50)
    const queued = await ctx.db
      .query("translations")
      .withIndex("by_status", (q) => q.eq("status", "queued"))
      .take(500)
    const row = (t: (typeof fresh)[number]) => ({
      _id: t._id,
      french: t.french,
      status: t.status,
      source: t.source,
    })
    return {
      sentences: [...fresh, ...pending]
        .sort((a, b) => a._creationTime - b._creationTime)
        .map(row),
      // File d'attente, la plus ancienne d'abord
      queued: queued.sort((a, b) => a._creationTime - b._creationTime).map(row),
      // Places libres à minuit : les phrases envoyées seront corrigées,
      // seules celles pas encore traduites restent dans New
      freeTonight: Math.max(0, NEW_COUNT - fresh.length),
    }
  },
})

export const listHistory = query({
  args: {},
  handler: async (ctx) => {
    const done = await ctx.db
      .query("translations")
      .withIndex("by_status_and_corrected", (q) => q.eq("status", "corrected"))
      .order("desc")
      .take(500)
    return done.map((t) => ({
      _id: t._id,
      french: t.french,
      translation: t.translation ?? "",
      correctedAt: t.correctedAt ?? t._creationTime,
      score: t.correction ? total(t.correction.score) : null,
    }))
  },
})

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const translationId = ctx.db.normalizeId("translations", id)
    if (!translationId) return null
    return await ctx.db.get(translationId)
  },
})

// Envoyer (ou modifier, tant que ce n'est pas corrigé) sa traduction
export const submit = mutation({
  args: { id: v.id("translations"), translation: v.string() },
  handler: async (ctx, { id, translation }) => {
    translation = translation.trim()
    if (!translation) throw new Error("Please write your translation first.")
    if (translation.length > MAX_LENGTH) {
      throw new Error("Your translation is too long.")
    }
    const t = await ctx.db.get(id)
    if (!t) throw new Error("Sentence not found.")
    if (t.status === "corrected") {
      throw new Error("This sentence has already been corrected.")
    }
    if (t.status === "queued") {
      throw new Error("This sentence isn't available yet.")
    }
    await ctx.db.patch(id, {
      translation,
      status: "pending",
      submittedAt: Date.now(),
    })
  },
})

// Ajouter sa propre phrase : elle passera en premier dans New à minuit
export const addOwn = mutation({
  args: { french: v.string() },
  handler: async (ctx, { french }) => {
    french = french.trim()
    if (!french) throw new Error("Please write a sentence first.")
    if (french.length > MAX_LENGTH)
      throw new Error("This sentence is too long.")
    await ctx.db.insert("translations", {
      french,
      source: "me",
      status: "queued",
    })
  },
})

export const removeQueued = mutation({
  args: { id: v.id("translations") },
  handler: async (ctx, { id }) => {
    const t = await ctx.db.get(id)
    if (t?.status === "queued") await ctx.db.delete(id)
  },
})

function total(score: { meaning: number; grammar: number; natural: number }) {
  return Math.round(
    score.meaning * 0.4 + score.grammar * 0.3 + score.natural * 0.3
  )
}

// ---- Utilisé par Claude (npx convex run … --prod) ----

export const listPending = internalQuery({
  args: {},
  handler: async (ctx) => {
    const pending = await ctx.db
      .query("translations")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(100)
    return pending.map((t) => ({
      id: t._id,
      french: t.french,
      translation: t.translation,
    }))
  },
})

export const saveCorrection = internalMutation({
  args: { id: v.id("translations"), correction: translationCorrection },
  handler: async (ctx, { id, correction }) => {
    const t = await ctx.db.get(id)
    if (!t || !t.translation) throw new Error("Nothing to correct.")
    for (const k of ["meaning", "grammar", "natural"] as const) {
      const n = correction.score[k]
      if (n < 0 || n > 100) throw new Error(`Score ${k} must be 0–100.`)
    }
    await ctx.db.patch(id, {
      correction,
      status: "corrected",
      correctedAt: Date.now(),
    })
  },
})

// Fait entrer les phrases de l'utilisateur dans New, puis dit combien de
// phrases Claude doit générer, avec toutes les phrases déjà utilisées
// (pour ne jamais en reproposer une)
export const prepareNew = internalMutation({
  args: {},
  handler: async (ctx) => {
    const inNew = async () =>
      (
        await ctx.db
          .query("translations")
          .withIndex("by_status", (q) => q.eq("status", "new"))
          .take(50)
      ).length +
      (
        await ctx.db
          .query("translations")
          .withIndex("by_status", (q) => q.eq("status", "pending"))
          .take(50)
      ).length
    const queued = await ctx.db
      .query("translations")
      .withIndex("by_status", (q) => q.eq("status", "queued"))
      .take(500)
    let count = await inNew()
    let promoted = 0
    for (const q of queued.sort((a, b) => a._creationTime - b._creationTime)) {
      if (count >= NEW_COUNT) break
      await ctx.db.patch(q._id, { status: "new" })
      count++
      promoted++
    }
    const all = await ctx.db.query("translations").take(5000)
    return {
      promoted,
      toGenerate: Math.max(0, NEW_COUNT - count),
      used: all.map((t) => t.french),
    }
  },
})

export const addGenerated = internalMutation({
  args: { sentences: v.array(v.string()) },
  handler: async (ctx, { sentences }) => {
    for (const french of sentences) {
      if (!french.trim()) continue
      await ctx.db.insert("translations", {
        french: french.trim(),
        source: "claude",
        status: "new",
      })
    }
    return `${sentences.length} phrase(s) ajoutée(s)`
  },
})
