import { v } from "convex/values"
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server"
import { conversationCorrection, conversationLine } from "./validators"

const MAX_ANSWER = 2_000

// ---- Takeaways (relevés sous chaque story) ----

export const listTakeaways = query({
  args: { story: v.string() },
  handler: async (ctx, { story }) => {
    return await ctx.db
      .query("takeaways")
      .withIndex("by_story", (q) => q.eq("story", story))
      .take(200)
  },
})

// Plusieurs stories à la fois (rappel sur la page d'une final conversation,
// et lecture par Claude avant d'écrire une final conversation)
export const listTakeawaysFor = query({
  args: { stories: v.array(v.string()) },
  handler: async (ctx, { stories }) => {
    const result: { story: string; texts: string[] }[] = []
    for (const story of stories.slice(0, 10)) {
      const rows = await ctx.db
        .query("takeaways")
        .withIndex("by_story", (q) => q.eq("story", story))
        .take(200)
      result.push({ story, texts: rows.map((r) => r.text) })
    }
    return result
  },
})

export const addTakeaway = mutation({
  args: { story: v.string(), text: v.string() },
  handler: async (ctx, { story, text }) => {
    text = text.trim()
    if (!text) throw new Error("Write something first.")
    if (text.length > 300) throw new Error("That's too long.")
    return await ctx.db.insert("takeaways", { story, text })
  },
})

export const removeTakeaway = mutation({
  args: { id: v.id("takeaways") },
  handler: async (ctx, { id }) => {
    await ctx.db.delete(id)
  },
})

// ---- Final conversations ----

export const getConversation = query({
  args: { key: v.string() },
  handler: async (ctx, { key }) => {
    return await ctx.db
      .query("conversations")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique()
  },
})

// Statut de chaque final conversation (pour la liste des stories)
export const conversationStatuses = query({
  args: { keys: v.array(v.string()) },
  handler: async (ctx, { keys }) => {
    const result: Record<string, "open" | "pending" | "corrected"> = {}
    for (const key of keys.slice(0, 20)) {
      const c = await ctx.db
        .query("conversations")
        .withIndex("by_key", (q) => q.eq("key", key))
        .unique()
      if (c) result[key] = c.status
    }
    return result
  },
})

export const submitAnswers = mutation({
  args: { key: v.string(), answers: v.array(v.string()) },
  handler: async (ctx, { key, answers }) => {
    const c = await ctx.db
      .query("conversations")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique()
    if (!c) throw new Error("This conversation doesn't exist yet.")
    if (c.status === "corrected") {
      throw new Error("This conversation is already corrected.")
    }
    const expected = c.lines.filter((l) => l.speaker === "you").length
    answers = answers.map((a) => a.trim())
    if (answers.length !== expected || answers.some((a) => !a)) {
      throw new Error("Please answer every line.")
    }
    if (answers.some((a) => a.length > MAX_ANSWER)) {
      throw new Error("One of your answers is too long.")
    }
    await ctx.db.patch(c._id, {
      answers,
      status: "pending",
      submittedAt: Date.now(),
    })
  },
})

// ---- Utilisé par Claude (CLI) ----

// Écrit (ou réécrit tant qu'elle n'a pas de réponses) une final conversation
export const createConversation = internalMutation({
  args: {
    key: v.string(),
    situation: v.string(),
    lines: v.array(conversationLine),
  },
  handler: async (ctx, { key, situation, lines }) => {
    if (!lines.some((l) => l.speaker === "you")) {
      throw new Error("The conversation needs at least one answer line.")
    }
    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique()
    if (existing) {
      if (existing.status !== "open") {
        throw new Error("Already answered: not overwriting it.")
      }
      await ctx.db.patch(existing._id, { situation, lines })
      return existing._id
    }
    return await ctx.db.insert("conversations", {
      key,
      situation,
      lines,
      status: "open",
    })
  },
})

export const listPendingConversations = internalQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("conversations")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .take(50)
    return rows.map((c) => ({
      key: c.key,
      situation: c.situation,
      lines: c.lines,
      answers: c.answers,
    }))
  },
})

export const saveConversationCorrection = internalMutation({
  args: { key: v.string(), correction: conversationCorrection },
  handler: async (ctx, { key, correction }) => {
    const c = await ctx.db
      .query("conversations")
      .withIndex("by_key", (q) => q.eq("key", key))
      .unique()
    if (!c || !c.answers) throw new Error("Nothing to correct.")
    if (correction.answers.length !== c.answers.length) {
      throw new Error(
        `Expected ${c.answers.length} corrected answers, got ${correction.answers.length}.`
      )
    }
    await ctx.db.patch(c._id, {
      correction,
      status: "corrected",
      correctedAt: Date.now(),
    })
  },
})
