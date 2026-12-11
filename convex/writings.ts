import { v } from "convex/values"
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server"
import { writingChange } from "./validators"

const MAX_LENGTH = 10_000

// ---- Utilisé par le site ----

// Sujets pas encore écrits (un sujet déjà utilisé n'est plus proposé)
export const listSubjects = query({
  args: {},
  handler: async (ctx) => {
    const subjects = await ctx.db.query("subjects").take(1000)
    const available: string[] = []
    for (const s of subjects) {
      const used = await ctx.db
        .query("writings")
        .withIndex("by_subject", (q) => q.eq("subject", s.text))
        .first()
      if (!used) available.push(s.text)
    }
    return available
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
      hasNotes: (w.noteItems?.length ?? 0) > 0,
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

// Ajoute une correction aux notes, ou la retire si elle y est déjà
export const toggleSavedChange = mutation({
  args: { id: v.id("writings"), index: v.number() },
  handler: async (ctx, { id, index }) => {
    const writing = await ctx.db.get(id)
    if (!writing) throw new Error("Writing not found.")
    if (!writing.changes || index < 0 || index >= writing.changes.length) {
      throw new Error("Correction not found.")
    }
    const items = writing.noteItems ?? []
    const isSaved = items.some((n) => n.kind === "change" && n.index === index)
    await ctx.db.patch(id, {
      noteItems: isSaved
        ? items.filter((n) => !(n.kind === "change" && n.index === index))
        : [...items, { kind: "change" as const, index, addedAt: Date.now() }],
    })
  },
})

export const addPersonalNote = mutation({
  args: { id: v.id("writings"), text: v.string() },
  handler: async (ctx, { id, text }) => {
    text = text.trim()
    if (!text) throw new Error("Your note is empty.")
    if (text.length > 2_000) throw new Error("Your note is too long.")
    const writing = await ctx.db.get(id)
    if (!writing) throw new Error("Writing not found.")
    await ctx.db.patch(id, {
      noteItems: [
        ...(writing.noteItems ?? []),
        { kind: "personal" as const, text, addedAt: Date.now() },
      ],
    })
  },
})

export const removePersonalNote = mutation({
  args: { id: v.id("writings"), addedAt: v.number() },
  handler: async (ctx, { id, addedAt }) => {
    const writing = await ctx.db.get(id)
    if (!writing) throw new Error("Writing not found.")
    await ctx.db.patch(id, {
      noteItems: (writing.noteItems ?? []).filter(
        (n) => !(n.kind === "personal" && n.addedAt === addedAt)
      ),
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
    changes: v.array(writingChange),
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
