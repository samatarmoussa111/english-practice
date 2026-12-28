import { v } from "convex/values"
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server"
import { catchCard, catchSource } from "./validators"

// ---- Utilisé par le site ----

export const list = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("catches").order("desc").take(500)
    return rows.map((c) => ({
      _id: c._id,
      text: c.text,
      title: c.card?.title,
      status: c.status,
    }))
  },
})

export const get = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    const catchId = ctx.db.normalizeId("catches", id)
    if (!catchId) return null
    return await ctx.db.get(catchId)
  },
})

export const add = mutation({
  args: {
    text: v.string(),
    note: v.optional(v.string()),
    source: v.optional(catchSource),
  },
  handler: async (ctx, { text, note, source }) => {
    text = text.trim()
    note = note?.trim() || undefined
    if (!text) throw new Error("Write what you want to keep first.")
    if (text.length > 500 || (note && note.length > 1000)) {
      throw new Error("That's too long.")
    }
    if (
      source &&
      (!source.href.startsWith("/grammar/") || source.context.length > 2000)
    ) {
      throw new Error("Invalid source.")
    }
    return await ctx.db.insert("catches", {
      text,
      note,
      source,
      status: "pending",
    })
  },
})

export const remove = mutation({
  args: { id: v.id("catches") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id)
  },
})

// ---- Utilisé par Claude (CLI) ----

export const listPending = internalQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("catches")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(100)
    return rows.map((c) => ({
      id: c._id,
      text: c.text,
      note: c.note,
      source: c.source,
    }))
  },
})

export const saveCard = internalMutation({
  args: { id: v.id("catches"), card: catchCard },
  handler: async (ctx, { id, card }) => {
    if (!(await ctx.db.get(id))) throw new Error("Catch not found.")
    if (card.situations.length === 0) {
      throw new Error("The card needs at least one situation.")
    }
    await ctx.db.patch(id, { card, status: "ready", readyAt: Date.now() })
  },
})
