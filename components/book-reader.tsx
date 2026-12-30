"use client"

import { useState } from "react"
import Link from "next/link"
import { useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { ChevronLeft, ChevronRight } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { useBookCode } from "@/components/book-gate"
import { BookNoteDialog } from "@/components/book-note-dialog"
import { buttonVariants } from "@/components/ui/button"

type Page = NonNullable<FunctionReturnType<typeof api.books.getPage>>
export type BookNote = Page["notes"][number]

export function BookReader({ slug, number }: { slug: string; number: number }) {
  const page = useQuery(api.books.getPage, {
    code: useBookCode(),
    slug,
    number,
  })
  // La note reste en mémoire pendant l'animation de fermeture
  const [note, setNote] = useState<BookNote | null>(null)
  const [open, setOpen] = useState(false)

  if (page === undefined) {
    return <div className="h-96 animate-pulse rounded-xl bg-muted" />
  }
  if (page === null) {
    return (
      <p className="text-muted-foreground">This page isn&apos;t here yet.</p>
    )
  }

  const show = (n: BookNote) => {
    setNote(n)
    setOpen(true)
  }

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{page.title}</h1>
        <p className="text-muted-foreground">
          {page.author} · Page {page.number}
        </p>
      </header>

      <article lang="en" className="flex flex-col gap-5">
        {page.blocks.map((block, i) => {
          const content = (
            <Passages
              text={block.text}
              notes={page.notes.filter((n) => n.block === i)}
              onOpen={show}
            />
          )
          return block.heading ? (
            <h2 key={i} className="mt-2 text-xl font-semibold">
              {content}
            </h2>
          ) : (
            <p key={i} className="text-lg leading-loose">
              {content}
            </p>
          )
        })}
      </article>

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

      <BookNoteDialog note={note} open={open} onOpenChange={setOpen} />
    </>
  )
}

// Un paragraphe où chaque passage expliqué est souligné et cliquable.
// Les notes arrivent triées et sans chevauchement (voir books:savePage).
function Passages({
  text,
  notes,
  onOpen,
}: {
  text: string
  notes: BookNote[]
  onOpen: (note: BookNote) => void
}) {
  const parts: React.ReactNode[] = []
  let position = 0
  for (const note of notes) {
    const start = text.indexOf(note.passage)
    parts.push(
      text.slice(position, start),
      // Un <button> ne passe pas à la ligne au milieu d'une phrase
      <span
        key={start}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        onClick={() => onOpen(note)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpen(note)
          }
        }}
        className="cursor-pointer rounded-sm box-decoration-clone underline decoration-amber-400 decoration-2 underline-offset-4 transition-colors hover:bg-amber-100 focus-visible:bg-amber-100 focus-visible:outline-none active:bg-amber-100 dark:decoration-amber-400/70 dark:hover:bg-amber-400/20 dark:focus-visible:bg-amber-400/20"
      >
        {note.passage}
      </span>
    )
    position = start + note.passage.length
  }
  parts.push(text.slice(position))
  return parts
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
    <span aria-disabled className={`${className} pointer-events-none opacity-40`}>
      {children}
    </span>
  ) : (
    <Link href={`/books/${slug}/${number}`} className={className}>
      {children}
    </Link>
  )
}
