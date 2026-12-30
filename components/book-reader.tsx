"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { ChevronLeft, ChevronRight, Lightbulb } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { useBookCode } from "@/components/book-gate"
import { BookNoteDialog } from "@/components/book-note-dialog"
import { BookSelection } from "@/components/book-selection"
import type { Pick, Toast } from "@/components/book-selection"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Page = NonNullable<FunctionReturnType<typeof api.books.getPage>>
export type BookNote = Page["notes"][number]
// Un passage choisi par l'utilisateur n'a pas encore d'explication
export type BookItem = BookNote | Page["requests"][number]

export function BookReader({ slug, number }: { slug: string; number: number }) {
  const code = useBookCode()
  const page = useQuery(api.books.getPage, { code, slug, number })
  const addPassage = useMutation(api.books.addPassage)
  const removePassage = useMutation(api.books.removePassage)
  // La note reste en mémoire pendant l'animation de fermeture
  const [item, setItem] = useState<BookItem | null>(null)
  const [open, setOpen] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), toast.onUndo ? 6000 : 3000)
    return () => clearTimeout(timer)
  }, [toast])

  if (page === undefined) {
    return <div className="h-96 animate-pulse rounded-xl bg-muted" />
  }
  if (page === null) {
    return (
      <p className="text-muted-foreground">This page isn&apos;t here yet.</p>
    )
  }

  const show = (i: BookItem) => {
    // Une sélection à la souris qui finit sur un passage n'est pas un clic
    if (!window.getSelection()?.isCollapsed) return
    setItem(i)
    setOpen(true)
  }

  async function add({ block, start, passage }: Pick) {
    try {
      const result = await addPassage({
        code,
        slug,
        number,
        block,
        start,
        passage,
      })
      setToast({
        text: {
          added: "Added. It will be explained tonight.",
          restored: "It's back.",
          already: "It's already on this page.",
        }[result],
      })
    } catch {
      setToast({ text: "Couldn't save it. Try again." })
    }
  }

  async function remove({ block, start, passage }: BookItem) {
    setOpen(false)
    try {
      await removePassage({ code, slug, number, block, start, passage })
      setToast({
        text: "Removed",
        onUndo: () => void add({ block, start, passage }),
      })
    } catch {
      setToast({ text: "Couldn't remove it. Try again." })
    }
  }

  const items: BookItem[] = [...page.notes, ...page.requests]

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{page.title}</h1>
        <p className="text-muted-foreground">
          {page.author} · Page {page.number}
        </p>
      </header>

      <BookSelection onAdd={add} toast={toast}>
        <article lang="en" className="flex flex-col gap-5">
          {page.blocks.map((block, i) => {
            const content = (
              <Passages
                text={block.text}
                items={items.filter((n) => n.block === i)}
                onOpen={show}
              />
            )
            return block.heading ? (
              <h2 key={i} data-block={i} className="mt-2 text-xl font-semibold">
                {content}
              </h2>
            ) : (
              <p key={i} data-block={i} className="text-lg leading-loose">
                {content}
              </p>
            )
          })}
        </article>
      </BookSelection>

      <nav
        aria-label="Pages"
        className="mt-auto flex items-center justify-between gap-3 border-t pt-4"
      >
        <PageLink slug={slug} number={page.previous}>
          <ChevronLeft data-icon="inline-start" /> Previous
        </PageLink>
        <span className="text-sm text-muted-foreground">
          Page {page.number}
        </span>
        <PageLink slug={slug} number={page.next}>
          Next <ChevronRight data-icon="inline-end" />
        </PageLink>
      </nav>

      <BookNoteDialog
        item={item}
        open={open}
        onOpenChange={setOpen}
        onRemove={remove}
      />
    </>
  )
}

const isWaiting = (item: BookItem) => !("title" in item)
const endOf = (item: BookItem) => item.start + item.passage.length

// Un paragraphe où chaque mot expliqué est souligné, et où chaque phrase
// expliquée (marker) se termine par une ampoule. Les passages soulignés ne se
// chevauchent jamais (voir convex/books.ts).
function Passages({
  text,
  items,
  onOpen,
}: {
  text: string
  items: BookItem[]
  onOpen: (item: BookItem) => void
}) {
  const underlined = items
    .filter((i) => !i.marker)
    .sort((a, b) => a.start - b.start)
  const markers = items
    .filter((i) => i.marker)
    .sort((a, b) => endOf(a) - endOf(b))
  const parts: React.ReactNode[] = []
  let position = 0

  // Texte simple jusqu'à `to`, coupé là où une ampoule doit apparaître
  function pushText(to: number) {
    while (markers.length && endOf(markers[0]) <= to) {
      const marker = markers.shift()!
      // Après le point ou la virgule qui suit, pour ne pas les détacher
      const after = text.slice(endOf(marker)).match(/^[.,;:!?”"]*/)![0].length
      const end = Math.min(to, Math.max(position, endOf(marker) + after))
      parts.push(
        text.slice(position, end),
        <Marker
          key={`marker-${marker.start}-${end}`}
          item={marker}
          onOpen={onOpen}
        />
      )
      position = end
    }
    parts.push(text.slice(position, to))
    position = to
  }

  for (const item of underlined) {
    pushText(item.start)
    parts.push(
      // Un <button> ne passe pas à la ligne au milieu d'une phrase
      <span
        key={item.start}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        onClick={() => onOpen(item)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpen(item)
          }
        }}
        className={cn(
          "cursor-pointer rounded-sm box-decoration-clone underline decoration-2 underline-offset-4 transition-colors focus-visible:outline-none",
          isWaiting(item)
            ? "decoration-muted-foreground decoration-dotted hover:bg-muted focus-visible:bg-muted"
            : "decoration-amber-400 hover:bg-amber-100 focus-visible:bg-amber-100 active:bg-amber-100 dark:decoration-amber-400/70 dark:hover:bg-amber-400/20 dark:focus-visible:bg-amber-400/20"
        )}
      >
        {item.passage}
      </span>
    )
    position = endOf(item)
  }
  pushText(text.length)
  return parts
}

function Marker({
  item,
  onOpen,
}: {
  item: BookItem
  onOpen: (item: BookItem) => void
}) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={`Explain: ${item.passage}`}
      onClick={() => onOpen(item)}
      className={cn(
        "mx-1 inline-flex size-6 cursor-pointer items-center justify-center rounded-full align-middle transition-colors",
        isWaiting(item)
          ? "border border-dashed border-muted-foreground text-muted-foreground hover:bg-muted"
          : "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-400/15 dark:text-amber-300 dark:hover:bg-amber-400/30"
      )}
    >
      <Lightbulb className="size-3.5" />
    </button>
  )
}

function PageLink({
  slug,
  number,
  children,
}: {
  slug: string
  number?: number
  children: React.ReactNode
}) {
  const className = buttonVariants({ variant: "outline", size: "lg" })
  return number === undefined ? (
    <span
      aria-disabled
      className={`${className} pointer-events-none opacity-40`}
    >
      {children}
    </span>
  ) : (
    <Link href={`/books/${slug}/${number}`} className={className}>
      {children}
    </Link>
  )
}
