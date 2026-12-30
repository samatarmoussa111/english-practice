import { v } from "convex/values"
import { internalMutation, internalQuery, query } from "./_generated/server"
import type { QueryCtx } from "./_generated/server"
import { bookBlock, bookNote } from "./validators"

// Les livres sont protégés par le droit d'auteur : leur texte reste dans la
// base (jamais dans le dépôt, qui est public) et n'est envoyé qu'avec le code
// d'accès BOOKS_CODE, une variable d'environnement Convex. Sans code défini,
// ou s'il est trop court pour résister aux essais, tout reste fermé.
const MIN_CODE_LENGTH = 8

function canRead(code: string) {
  const expected = process.env.BOOKS_CODE
  return (
    !!expected && expected.length >= MIN_CODE_LENGTH && code === expected
  )
}

async function findBook(ctx: QueryCtx, slug: string) {
  return await ctx.db
    .query("books")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique()
}

// ---- Utilisé par le site ----

export const checkCode = query({
  args: { code: v.string() },
  handler: async (_ctx, { code }) => canRead(code),
})

export const list = query({
  args: { code: v.string() },
  handler: async (ctx, { code }) => {
    if (!canRead(code)) return null
    const books = await ctx.db.query("books").take(100)
    return await Promise.all(
      books.map(async (b) => {
        const first = await ctx.db
          .query("bookPages")
          .withIndex("by_book_and_number", (q) => q.eq("bookId", b._id))
          .first()
        return {
          slug: b.slug,
          title: b.title,
          author: b.author,
          firstPage: first?.number,
        }
      })
    )
  },
})

export const getPage = query({
  args: { code: v.string(), slug: v.string(), number: v.number() },
  handler: async (ctx, { code, slug, number }) => {
    if (!canRead(code)) return null
    const book = await findBook(ctx, slug)
    if (!book) return null
    const page = await ctx.db
      .query("bookPages")
      .withIndex("by_book_and_number", (q) =>
        q.eq("bookId", book._id).eq("number", number)
      )
      .unique()
    if (!page) return null
    const previous = await ctx.db
      .query("bookPages")
      .withIndex("by_book_and_number", (q) =>
        q.eq("bookId", book._id).lt("number", number)
      )
      .order("desc")
      .first()
    const next = await ctx.db
      .query("bookPages")
      .withIndex("by_book_and_number", (q) =>
        q.eq("bookId", book._id).gt("number", number)
      )
      .first()
    return {
      title: book.title,
      author: book.author,
      number: page.number,
      blocks: page.blocks,
      notes: page.notes,
      previous: previous?.number,
      next: next?.number,
    }
  },
})

// ---- Utilisé par Claude (CLI) ----

export const saveBook = internalMutation({
  args: { slug: v.string(), title: v.string(), author: v.string() },
  handler: async (ctx, book) => {
    const existing = await findBook(ctx, book.slug)
    if (existing) await ctx.db.patch(existing._id, book)
    else await ctx.db.insert("books", book)
  },
})

// Pages déjà en ligne et expressions déjà expliquées, pour ne pas se répéter
// et pouvoir rappeler une page précédente
export const overview = internalQuery({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    const book = await findBook(ctx, slug)
    if (!book) return null
    const pages = await ctx.db
      .query("bookPages")
      .withIndex("by_book_and_number", (q) => q.eq("bookId", book._id))
      .take(1000)
    return pages.map((p) => ({
      number: p.number,
      titles: p.notes.map((n) => n.title),
    }))
  },
})

// Crée la page, ou la remplace si ce numéro existe déjà
export const savePage = internalMutation({
  args: {
    slug: v.string(),
    number: v.number(),
    blocks: v.array(bookBlock),
    notes: v.array(bookNote),
  },
  handler: async (ctx, { slug, number, blocks, notes }) => {
    const book = await findBook(ctx, slug)
    if (!book) throw new Error("Book not found: run books:saveBook first.")

    // Chaque passage doit se retrouver sans ambiguïté, sans en couvrir un autre
    const spans = notes.map((n) => {
      const text = blocks[n.block]?.text ?? ""
      const start = text.indexOf(n.passage)
      if (!n.passage || start < 0) {
        throw new Error(`Not found in block ${n.block}: "${n.passage}"`)
      }
      if (text.indexOf(n.passage, start + 1) >= 0) {
        throw new Error(`More than once in block ${n.block}: "${n.passage}"`)
      }
      return { block: n.block, start, end: start + n.passage.length, note: n }
    })
    spans.sort((a, b) => a.block - b.block || a.start - b.start)
    spans.forEach((s, i) => {
      const before = spans[i - 1]
      if (before && before.block === s.block && before.end > s.start) {
        throw new Error(
          `Overlap: "${before.note.passage}" and "${s.note.passage}"`
        )
      }
    })

    const page = { bookId: book._id, number, blocks, notes: spans.map((s) => s.note) }
    const existing = await ctx.db
      .query("bookPages")
      .withIndex("by_book_and_number", (q) =>
        q.eq("bookId", book._id).eq("number", number)
      )
      .unique()
    if (existing) await ctx.db.replace(existing._id, page)
    else await ctx.db.insert("bookPages", page)
  },
})
