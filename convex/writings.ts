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
    v.literal("natural"),
    v.literal("detail")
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

export const listPictures = query({
  args: {},
  handler: async (ctx) => {
    const pictures = await ctx.db.query("pictures").take(500)
    return pictures.map(({ slug, title, image }) => ({ slug, title, image }))
  },
})

export const createPicture = mutation({
  args: { slug: v.string(), original: v.string() },
  handler: async (ctx, { slug, original }) => {
    original = original.trim()
    if (!original) throw new Error("Please write something first.")
    if (original.length > MAX_LENGTH) throw new Error("Your text is too long.")
    const picture = await ctx.db
      .query("pictures")
      .withIndex("by_slug", (q) => q.eq("slug", slug))
      .unique()
    if (!picture) throw new Error("Picture not found.")
    return await ctx.db.insert("writings", {
      subject: picture.title,
      picture: { slug: picture.slug, title: picture.title, image: picture.image },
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
      image: w.picture?.image ?? null,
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
      // Pour une description de photo : le fichier à regarder avant de corriger
      pictureFile: w.picture ? `public${w.picture.image}` : null,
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
