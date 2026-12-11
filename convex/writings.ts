import { v } from "convex/values"
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server"

const MAX_LENGTH = 10_000

const changeValidator = v.object({
  type: v.union(
    v.literal("translation"),
    v.literal("mistake"),
    v.literal("natural")
  ),
  original: v.string(),
  corrected: v.string(),
  explanation: v.string(),
})

// ---- Utilisé par le site ----

export const listSubjects = query({
  args: {},
  handler: async (ctx) => {
    const subjects = await ctx.db.query("subjects").take(1000)
    return subjects.map((s) => s.text)
  },
})

export const create = mutation({
  args: { subject: v.string(), original: v.string() },
  handler: async (ctx, { subject, original }) => {
    subject = subject.trim()
    original = original.trim()
    if (!subject) throw new Error("Please choose a subject.")
    if (!original) throw new Error("Please write something first.")
    if (subject.length > 500 || original.length > MAX_LENGTH) {
      throw new Error("Your text is too long.")
    }
    return await ctx.db.insert("writings", {
      subject,
      original,
      status: "pending",
      notes: "",
    })
  },
})

export const list = query({
  args: {},
  handler: async (ctx) => {
    const writings = await ctx.db.query("writings").order("desc").take(200)
    return writings.map((w) => ({
      _id: w._id,
      _creationTime: w._creationTime,
      subject: w.subject,
      status: w.status,
      hasNotes:
        w.notes.trim().length > 0 || (w.savedChanges?.length ?? 0) > 0,
    }))
  },
})

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const writingId = ctx.db.normalizeId("writings", id)
    if (!writingId) return null
    return await ctx.db.get(writingId)
  },
})

export const updateNotes = mutation({
  args: { id: v.id("writings"), notes: v.string() },
  handler: async (ctx, { id, notes }) => {
    if (notes.length > MAX_LENGTH) throw new Error("Your notes are too long.")
    const writing = await ctx.db.get(id)
    if (!writing) throw new Error("Writing not found.")
    await ctx.db.patch(id, { notes })
  },
})

// Ajoute une correction aux notes, ou la retire si elle y est déjà
export const toggleSavedChange = mutation({
  args: { id: v.id("writings"), index: v.number() },
  handler: async (ctx, { id, index }) => {
    const writing = await ctx.db.get(id)
    if (!writing) throw new Error("Writing not found.")
    if (!writing.changes || index < 0 || index >= writing.changes.length) {
      throw new Error("Correction not found.")
    }
    const saved = writing.savedChanges ?? []
    await ctx.db.patch(id, {
      savedChanges: saved.includes(index)
        ? saved.filter((i) => i !== index)
        : [...saved, index],
    })
  },
})

// ---- Utilisé par Claude, en ligne de commande (voir CLAUDE.md) ----

export const listPending = internalQuery({
  args: {},
  handler: async (ctx) => {
    const pending = await ctx.db
      .query("writings")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(50)
    return pending.map((w) => ({
      id: w._id,
      subject: w.subject,
      original: w.original,
    }))
  },
})

export const saveCorrection = internalMutation({
  args: {
    id: v.id("writings"),
    finalText: v.string(),
    changes: v.array(changeValidator),
  },
  handler: async (ctx, { id, finalText, changes }) => {
    const writing = await ctx.db.get(id)
    if (!writing) throw new Error("Writing not found.")
    // Les notes de l'utilisateur ne sont jamais touchées ici.
    await ctx.db.patch(id, {
      status: "corrected",
      finalText,
      changes,
      correctedAt: Date.now(),
    })
  },
})
