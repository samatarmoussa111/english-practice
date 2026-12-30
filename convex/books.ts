import { v } from "convex/values"
import type { Infer } from "convex/values"
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server"
import type { QueryCtx } from "./_generated/server"
import { bookBlock, bookNote, bookRequest } from "./validators"

// Les livres sont protégés par le droit d'auteur : leur texte reste dans la
// base (jamais dans le dépôt, qui est public) et n'est envoyé qu'avec le code
// d'accès BOOKS_CODE, une variable d'environnement Convex. Sans code défini,
// ou s'il est trop court pour résister aux essais, tout reste fermé.
const MIN_CODE_LENGTH = 8

function canRead(code: string) {
  const expected = process.env.BOOKS_CODE
  return !!expected && expected.length >= MIN_CODE_LENGTH && code === expected
}

async function findBook(ctx: QueryCtx, slug: string) {
  return await ctx.db
    .query("books")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .unique()
}

async function findPage(ctx: QueryCtx, slug: string, number: number) {
  const book = await findBook(ctx, slug)
  if (!book) return null
  return await ctx.db
    .query("bookPages")
    .withIndex("by_book_and_number", (q) =>
      q.eq("bookId", book._id).eq("number", number)
    )
    .unique()
}

type Block = Infer<typeof bookBlock>
type Passage = Infer<typeof bookRequest>

// Retrouve la position exacte d'un passage dans son paragraphe
function locate<T extends Passage>(blocks: Block[], p: T) {
  const text = blocks[p.block]?.text ?? ""
  const first = text.indexOf(p.passage)
  if (!p.passage || first < 0) {
    throw new Error(`Not found in block ${p.block}: "${p.passage}"`)
  }
  if (p.start === undefined && text.indexOf(p.passage, first + 1) >= 0) {
    throw new Error(
      `More than once in block ${p.block}, give start: "${p.passage}"`
    )
  }
  const start = p.start ?? first
  if (!text.startsWith(p.passage, start)) {
    throw new Error(`Wrong start in block ${p.block}: "${p.passage}"`)
  }
  return { ...p, start }
}

type Located = Passage & { start: number }

const same = (a: Located, b: Located) =>
  a.block === b.block && a.start === b.start && a.passage === b.passage

const overlap = (a: Located, b: Located) =>
  a.block === b.block &&
  a.start < b.start + b.passage.length &&
  b.start < a.start + a.passage.length

const inOrder = (a: Located, b: Located) =>
  a.block - b.block || a.start - b.start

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
      notes: page.notes.map((n) => locate(page.blocks, n)),
      requests: (page.requests ?? []).map((r) => locate(page.blocks, r)),
      previous: previous?.number,
      next: next?.number,
    }
  },
})

const passageArgs = {
  code: v.string(),
  slug: v.string(),
  number: v.number(),
  block: v.number(),
  start: v.number(),
  passage: v.string(),
}

// Ajoute un passage à expliquer. S'il avait été retiré, son explication revient.
export const addPassage = mutation({
  args: passageArgs,
  handler: async (ctx, { code, slug, number, ...args }) => {
    if (!canRead(code)) throw new Error("Wrong code.")
    const page = await findPage(ctx, slug, number)
    if (!page) throw new Error("Page not found.")
    const picked = locate(page.blocks, args)
    const notes = page.notes.map((n) => locate(page.blocks, n))
    const requests = (page.requests ?? []).map((r) => locate(page.blocks, r))
    const removed = (page.removed ?? []).map((n) => locate(page.blocks, n))
    const shown = [...notes, ...requests]
    if (shown.some((p) => same(p, picked))) return "already" as const
    if (requests.length >= 100) throw new Error("Too many passages waiting.")

    const crosses = shown.some((p) => !p.marker && overlap(p, picked))
    const old = removed.find((n) => same(n, picked))
    if (old) {
      const back = { ...old, marker: old.marker || crosses || undefined }
      await ctx.db.patch(page._id, {
        notes: [...notes, back].sort(inOrder),
        removed: removed.filter((n) => n !== old),
      })
      return "restored" as const
    }
    await ctx.db.patch(page._id, {
      requests: [...requests, { ...picked, marker: crosses || undefined }],
    })
    return "added" as const
  },
})

export const removePassage = mutation({
  args: passageArgs,
  handler: async (ctx, { code, slug, number, ...args }) => {
    if (!canRead(code)) throw new Error("Wrong code.")
    const page = await findPage(ctx, slug, number)
    if (!page) throw new Error("Page not found.")
    const picked = locate(page.blocks, args)
    const isPicked = (p: Passage) => same(locate(page.blocks, p), picked)
    const note = page.notes.find(isPicked)
    await ctx.db.patch(page._id, {
      notes: page.notes.filter((n) => !isPicked(n)),
      requests: (page.requests ?? []).filter((r) => !isPicked(r)),
      // L'explication est gardée : annuler ou rechoisir le passage la remet
      removed: note ? [...(page.removed ?? []), note] : page.removed,
    })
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
      removed: (p.removed ?? []).map((n) => n.passage),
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

    const placed = notes.map((n) => locate(blocks, n)).sort(inOrder)
    placed.forEach((n, i) => {
      for (const other of placed.slice(i + 1)) {
        if (same(n, other)) throw new Error(`Twice: "${n.passage}"`)
        if (!n.marker && !other.marker && overlap(n, other)) {
          throw new Error(`Overlap: "${n.passage}" and "${other.passage}"`)
        }
      }
    })

    // Une page réécrite garde les choix de l'utilisateur
    const existing = await findPage(ctx, slug, number)
    const requests = (existing?.requests ?? [])
      .map((r) => locate(blocks, r))
      .filter((r) => !placed.some((n) => same(n, r)))
      .map((r) => ({
        ...r,
        marker:
          r.marker ||
          placed.some((n) => !n.marker && overlap(n, r)) ||
          undefined,
      }))
    const removed = (existing?.removed ?? []).map((n) => locate(blocks, n))
    const refused = placed.find((n) => removed.some((r) => same(n, r)))
    if (refused) {
      throw new Error(`Removed by the user, leave it out: "${refused.passage}"`)
    }

    const page = {
      bookId: book._id,
      number,
      blocks,
      notes: placed,
      requests,
      removed,
    }
    if (existing) await ctx.db.replace(existing._id, page)
    else await ctx.db.insert("bookPages", page)
  },
})

// Passages choisis par l'utilisateur, avec le paragraphe d'où ils viennent
export const listPending = internalQuery({
  args: {},
  handler: async (ctx) => {
    const pages = await ctx.db.query("bookPages").take(1000)
    const pending = await Promise.all(
      pages
        .filter((p) => p.requests?.length)
        .map(async (p) => {
          const book = await ctx.db.get(p.bookId)
          return (p.requests ?? []).map((r) => ({
            slug: book?.slug,
            number: p.number,
            block: r.block,
            start: r.start,
            passage: r.passage,
            context: p.blocks[r.block].text,
          }))
        })
    )
    return pending.flat()
  },
})

// Enregistre l'explication d'un passage choisi par l'utilisateur
export const saveNote = internalMutation({
  args: { slug: v.string(), number: v.number(), note: bookNote },
  handler: async (ctx, { slug, number, note }) => {
    const page = await findPage(ctx, slug, number)
    if (!page) throw new Error("Page not found.")
    const placed = locate(page.blocks, note)
    const requests = (page.requests ?? []).map((r) => locate(page.blocks, r))
    const request = requests.find((r) => same(r, placed))
    if (!request) throw new Error(`Not waiting: "${note.passage}"`)
    const notes = page.notes.map((n) => locate(page.blocks, n))
    await ctx.db.patch(page._id, {
      notes: [...notes, { ...placed, marker: request.marker }].sort(inOrder),
      requests: requests.filter((r) => r !== request),
    })
  },
})
