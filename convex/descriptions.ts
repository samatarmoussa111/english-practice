import { v } from "convex/values"
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server"
import { descriptionChange } from "./validators"

// Descriptions de photo (page /picture). Séparées des writings :
// table, historique et corrections à part.

const MAX_LENGTH = 10_000

// ---- Utilisé par le site ----

// Photos pas encore décrites (une photo décrite n'est plus proposée)
export const listPictures = query({
  args: {},
  handler: async (ctx) => {
    const pictures = await ctx.db.query("pictures").take(500)
    const available = []
    for (const p of pictures) {
      const described = await ctx.db
        .query("descriptions")
        .withIndex("by_picture", (q) => q.eq("picture.slug", p.slug))
        .first()
      if (!described) {
        available.push({ slug: p.slug, title: p.title, image: p.image })
      }
    }
    return { available, total: pictures.length }
  },
})

export const create = mutation({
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
    const described = await ctx.db
      .query("descriptions")
      .withIndex("by_picture", (q) => q.eq("picture.slug", slug))
      .first()
    if (described) throw new Error("You have already described this picture.")
    return await ctx.db.insert("descriptions", {
      picture: {
        slug: picture.slug,
        title: picture.title,
        image: picture.image,
      },
      original,
      status: "pending",
    })
  },
})

export const list = query({
  args: {},
  handler: async (ctx) => {
    const descriptions = await ctx.db
      .query("descriptions")
      .order("desc")
      .take(200)
    return descriptions.map((d) => ({
      _id: d._id,
      _creationTime: d._creationTime,
      title: d.picture.title,
      image: d.picture.image,
      status: d.status,
      hasNotes: (d.noteItems?.length ?? 0) > 0,
    }))
  },
})

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const descriptionId = ctx.db.normalizeId("descriptions", id)
    if (!descriptionId) return null
    return await ctx.db.get(descriptionId)
  },
})

// Ajoute une correction aux notes, ou la retire si elle y est déjà
export const toggleSavedChange = mutation({
  args: { id: v.id("descriptions"), index: v.number() },
  handler: async (ctx, { id, index }) => {
    const description = await ctx.db.get(id)
    if (!description) throw new Error("Description not found.")
    if (
      !description.changes ||
      index < 0 ||
      index >= description.changes.length
    ) {
      throw new Error("Correction not found.")
    }
    const items = description.noteItems ?? []
    const isSaved = items.some((n) => n.kind === "change" && n.index === index)
    await ctx.db.patch(id, {
      noteItems: isSaved
        ? items.filter((n) => !(n.kind === "change" && n.index === index))
        : [...items, { kind: "change" as const, index, addedAt: Date.now() }],
    })
  },
})

export const addPersonalNote = mutation({
  args: { id: v.id("descriptions"), text: v.string() },
  handler: async (ctx, { id, text }) => {
    text = text.trim()
    if (!text) throw new Error("Your note is empty.")
    if (text.length > 2_000) throw new Error("Your note is too long.")
    const description = await ctx.db.get(id)
    if (!description) throw new Error("Description not found.")
    await ctx.db.patch(id, {
      noteItems: [
        ...(description.noteItems ?? []),
        { kind: "personal" as const, text, addedAt: Date.now() },
      ],
    })
  },
})

export const removePersonalNote = mutation({
  args: { id: v.id("descriptions"), addedAt: v.number() },
  handler: async (ctx, { id, addedAt }) => {
    const description = await ctx.db.get(id)
    if (!description) throw new Error("Description not found.")
    await ctx.db.patch(id, {
      noteItems: (description.noteItems ?? []).filter(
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
      .query("descriptions")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(50)
    return pending.map((d) => ({
      id: d._id,
      title: d.picture.title,
      // Le fichier à regarder avant de corriger
      pictureFile: `public${d.picture.image}`,
      original: d.original,
    }))
  },
})

export const saveCorrection = internalMutation({
  args: {
    id: v.id("descriptions"),
    finalText: v.string(),
    changes: v.array(descriptionChange),
  },
  handler: async (ctx, { id, finalText, changes }) => {
    const description = await ctx.db.get(id)
    if (!description) throw new Error("Description not found.")
    // Les notes de l'utilisateur ne sont jamais touchées ici.
    await ctx.db.patch(id, {
      status: "corrected",
      finalText,
      changes,
      correctedAt: Date.now(),
    })
  },
})
