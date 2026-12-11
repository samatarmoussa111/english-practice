"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  NotebookPen,
  Plus,
  Volume2,
  X,
} from "lucide-react"

import { api } from "@/convex/_generated/api"
import type { Doc, Id } from "@/convex/_generated/dataModel"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { StatusBadge } from "@/components/writing-status-badge"
import { formatDate } from "@/lib/format"
import { speak } from "@/lib/speech"
import { cn } from "@/lib/utils"

type Change = NonNullable<Doc<"writings">["changes"]>[number]

const CHANGE_TYPES: Record<
  Change["type"],
  { label: string; description: string; className: string }
> = {
  translation: {
    label: "Translation",
    description: "What you wrote in French, said naturally in English.",
    className:
      "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
  mistake: {
    label: "Mistake",
    description: "Spelling and grammar corrections.",
    className:
      "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  },
  natural: {
    label: "More natural",
    description: "Correct, but a native speaker would say it differently.",
    className:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  },
}

export function WritingResult({ id }: { id: string }) {
  const writing = useQuery(api.writings.get, { id })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-8 px-4 py-12">
      <div className="flex items-center justify-between">
        <Link
          href="/writing/history"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> History
        </Link>
        <Link
          href="/writing"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          New writing
        </Link>
      </div>

      {writing === undefined ? (
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      ) : writing === null ? (
        <p className="text-muted-foreground">This writing doesn&apos;t exist.</p>
      ) : (
        <Result writing={writing} />
      )}
    </main>
  )
}

function Result({ writing }: { writing: Doc<"writings"> }) {
  const corrected = writing.status === "corrected"
  const changes = writing.changes ?? []
  const saved = writing.savedChanges ?? []
  const toggleSaved = useMutation(api.writings.toggleSavedChange)
  const notes = useAutosavedNotes(writing._id, writing.notes)
  const [notesOpen, setNotesOpen] = useState(
    writing.notes.trim().length > 0 || saved.length > 0
  )

  function toggle(index: number) {
    if (!saved.includes(index)) setNotesOpen(true)
    toggleSaved({ id: writing._id, index })
  }

  return (
    <>
      <header className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <StatusBadge status={writing.status} />
          <span>{formatDate(writing._creationTime)}</span>
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-balance">
          {writing.subject}
        </h1>
      </header>

      {!corrected && (
        <Card>
          <CardContent className="flex flex-row items-start gap-3">
            <Clock className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
            <p>
              Your writing has been saved. Its correction will appear here as
              soon as it&apos;s ready.
            </p>
          </CardContent>
        </Card>
      )}

      <div className={cn("grid gap-4", corrected && "md:grid-cols-2")}>
        <TextCard title="Your original" text={writing.original} muted={corrected} />
        {corrected && writing.finalText && (
          <TextCard title="Final version" text={writing.finalText} canListen />
        )}
      </div>

      {corrected && (
        <Changes changes={changes} saved={saved} onToggle={toggle} />
      )}

      {corrected &&
        (notesOpen ? (
          <Notes
            changes={changes}
            saved={saved}
            onRemove={toggle}
            notes={notes}
          />
        ) : (
          <Button
            size="lg"
            variant="outline"
            className="w-fit"
            onClick={() => setNotesOpen(true)}
          >
            <NotebookPen data-icon="inline-start" />
            Take notes
          </Button>
        ))}
    </>
  )
}

function TextCard({
  title,
  text,
  muted,
  canListen,
}: {
  title: string
  text: string
  muted?: boolean
  canListen?: boolean
}) {
  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle>{title}</CardTitle>
        {canListen && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => speak(text)}
            aria-label={`Listen to the ${title.toLowerCase()}`}
            title="Listen"
          >
            <Volume2 />
          </Button>
        )}
      </CardHeader>
      <CardContent>
        <p
          className={cn(
            "text-base leading-relaxed whitespace-pre-wrap",
            muted && "text-muted-foreground"
          )}
        >
          {text}
        </p>
      </CardContent>
    </Card>
  )
}

function TypePill({ type }: { type: Change["type"] }) {
  const info = CHANGE_TYPES[type]
  return (
    <span className={cn("rounded-md px-2 py-0.5 text-sm", info.className)}>
      {info.label}
    </span>
  )
}

function ChangeLine({ change }: { change: Change }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base">
      <span className="text-muted-foreground line-through decoration-1">
        {change.original}
      </span>
      <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
      <span className="font-medium">{change.corrected}</span>
    </div>
  )
}

function Changes({
  changes,
  saved,
  onToggle,
}: {
  changes: Change[]
  saved: number[]
  onToggle: (index: number) => void
}) {
  if (changes.length === 0) {
    return (
      <p className="text-muted-foreground">Nothing to correct. Well done!</p>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold tracking-tight">
        What changed ({changes.length})
      </h2>
      {(Object.keys(CHANGE_TYPES) as Change["type"][]).map((type) => {
        const ofType = changes
          .map((change, index) => ({ change, index }))
          .filter(({ change }) => change.type === type)
        if (ofType.length === 0) return null
        return (
          <div key={type} className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="flex items-center gap-2 font-medium">
                <TypePill type={type} />
                <span className="text-sm text-muted-foreground">
                  {ofType.length}
                </span>
              </h3>
              <p className="text-sm text-muted-foreground">
                {CHANGE_TYPES[type].description}
              </p>
            </div>
            <ul className="flex flex-col gap-2">
              {ofType.map(({ change, index }) => {
                const isSaved = saved.includes(index)
                return (
                  <li
                    key={index}
                    className="flex flex-col gap-2 rounded-xl p-4 ring-1 ring-foreground/10"
                  >
                    <ChangeLine change={change} />
                    <div className="flex items-end justify-between gap-2">
                      <p className="text-sm text-muted-foreground">
                        {change.explanation}
                      </p>
                      <Button
                        variant={isSaved ? "secondary" : "ghost"}
                        size="xs"
                        className="shrink-0"
                        onClick={() => onToggle(index)}
                        aria-pressed={isSaved}
                      >
                        {isSaved ? (
                          <Check data-icon="inline-start" />
                        ) : (
                          <Plus data-icon="inline-start" />
                        )}
                        {isSaved ? "In my notes" : "Add to notes"}
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </section>
  )
}

// Notes personnelles enregistrées automatiquement, 800 ms après la dernière frappe
function useAutosavedNotes(id: Id<"writings">, initial: string) {
  const updateNotes = useMutation(api.writings.updateNotes)
  const [value, setValue] = useState(initial)
  const [status, setStatus] = useState<"saved" | "saving" | "error">("saved")
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function change(next: string) {
    setValue(next)
    setStatus("saving")
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      updateNotes({ id, notes: next })
        .then(() => setStatus("saved"))
        .catch(() => setStatus("error"))
    }, 800)
  }

  useEffect(() => () => clearTimeout(timer.current), [])

  return { value, status, change }
}

function Notes({
  changes,
  saved,
  onRemove,
  notes,
}: {
  changes: Change[]
  saved: number[]
  onRemove: (index: number) => void
  notes: ReturnType<typeof useAutosavedNotes>
}) {
  const savedChanges = saved
    .filter((index) => changes[index])
    .map((index) => ({ index, change: changes[index] }))

  return (
    <section className="flex flex-col gap-6 rounded-2xl bg-muted/40 p-4 ring-1 ring-foreground/10 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
        <NotebookPen className="size-5" /> My notes
      </h2>

      <div className="flex flex-col gap-3">
        <h3 className="font-medium">
          Corrections to remember{" "}
          <span className="text-sm font-normal text-muted-foreground">
            {savedChanges.length}
          </span>
        </h3>
        {savedChanges.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Click &ldquo;Add to notes&rdquo; on a correction above to keep it
            here.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {savedChanges.map(({ index, change }) => (
              <li
                key={index}
                className="flex items-start gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <TypePill type={change.type} />
                  </div>
                  <ChangeLine change={change} />
                  <p className="text-sm text-muted-foreground">
                    {change.explanation}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="shrink-0 text-muted-foreground"
                  onClick={() => onRemove(index)}
                  aria-label={`Remove "${change.corrected}" from my notes`}
                  title="Remove from my notes"
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="notes" className="font-medium">
            Personal notes
          </Label>
          <span
            className={cn(
              "text-sm text-muted-foreground",
              notes.status === "error" && "text-destructive"
            )}
            aria-live="polite"
          >
            {notes.status === "saving"
              ? "Saving…"
              : notes.status === "error"
                ? "Not saved. Check your connection."
                : "Saved"}
          </span>
        </div>
        <Textarea
          id="notes"
          value={notes.value}
          onChange={(e) => notes.change(e.target.value)}
          placeholder="Anything else you want to remember…"
          className="min-h-32 bg-card text-base leading-relaxed"
        />
      </div>
    </section>
  )
}
