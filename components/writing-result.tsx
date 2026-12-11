"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { TranslateChat } from "@/components/translate-chat"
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
    className: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
  mistake: {
    label: "Mistake",
    description: "Spelling and grammar corrections.",
    className: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  },
  natural: {
    label: "More natural",
    description: "Correct, but a native speaker would say it differently.",
    className:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  },
  detail: {
    label: "Missing detail",
    description: "Things in the picture you could also have described.",
    className:
      "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  },
}

export function WritingResult({ id }: { id: string }) {
  const writing = useQuery(api.writings.get, { id })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-8 px-4 pt-12 pb-28">
      <div className="flex items-center justify-between">
        <Link
          href="/writing/history"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> History
        </Link>
        {writing?.picture ? (
          <Link
            href="/picture"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            New picture
          </Link>
        ) : (
          <Link
            href="/writing"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            New writing
          </Link>
        )}
      </div>

      {writing === undefined ? (
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      ) : writing === null ? (
        <p className="text-muted-foreground">
          This writing doesn&apos;t exist.
        </p>
      ) : (
        <Result writing={writing} />
      )}
      <TranslateChat />
    </main>
  )
}

function Result({ writing }: { writing: Doc<"writings"> }) {
  const corrected = writing.status === "corrected"
  const changes = writing.changes ?? []
  const noteItems = writing.noteItems ?? []
  const saved = noteItems.flatMap((n) => (n.kind === "change" ? [n.index] : []))
  const toggleSaved = useMutation(api.writings.toggleSavedChange)
  const [notesOpen, setNotesOpen] = useState(noteItems.length > 0)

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

      {writing.picture && (
        <Card className="gap-0 overflow-hidden py-0">
          <div className="relative aspect-[3/2] bg-muted">
            <Image
              src={writing.picture.image}
              alt={writing.picture.title}
              fill
              priority
              sizes="(min-width: 896px) 864px, 100vw"
              className="object-contain"
            />
          </div>
        </Card>
      )}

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

      <Texts
        original={writing.original}
        finalText={corrected ? writing.finalText : undefined}
        highlights={changes
          .filter((c) => c.type === "detail")
          .map((c) => c.corrected)}
      />

      {corrected && (
        <Changes changes={changes} saved={saved} onToggle={toggle} />
      )}

      {corrected &&
        (notesOpen ? (
          <Notes
            id={writing._id}
            changes={changes}
            items={noteItems}
            onRemoveChange={toggle}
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

// Hauteur maximale des textes repliés (en px), environ 12 lignes
const COLLAPSED_HEIGHT = 320

function Texts({
  original,
  finalText,
  highlights = [],
}: {
  original: string
  finalText?: string
  highlights?: string[]
}) {
  const [expanded, setExpanded] = useState(false)
  const [overflowing, setOverflowing] = useState<Record<string, boolean>>({})
  const canExpand = Object.values(overflowing).some(Boolean)
  const collapsed = canExpand && !expanded
  const report = (key: string) => (value: boolean) =>
    setOverflowing((prev) =>
      prev[key] === value ? prev : { ...prev, [key]: value }
    )

  return (
    <div className="flex flex-col gap-3">
      <div
        className={cn("grid items-start gap-4", finalText && "md:grid-cols-2")}
      >
        <TextCard
          title="Your original"
          text={original}
          muted={!!finalText}
          collapsed={collapsed}
          onOverflowChange={report("original")}
        />
        {finalText && (
          <TextCard
            title="Final version"
            text={finalText}
            highlights={highlights}
            canListen
            collapsed={collapsed}
            onOverflowChange={report("final")}
          />
        )}
      </div>
      {canExpand && (
        <Button
          variant="outline"
          className="w-fit self-center"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
        >
          <ChevronDown
            data-icon="inline-start"
            className={cn("transition-transform", expanded && "rotate-180")}
          />
          {expanded ? "Show less" : "Show the full texts"}
        </Button>
      )}
      {finalText && highlights.length > 0 && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <mark className={cn("rounded px-1.5", HIGHLIGHT)}>Highlighted</mark>
          Details from the picture you didn&apos;t mention.
        </p>
      )}
    </div>
  )
}

function TextCard({
  title,
  text,
  highlights = [],
  muted,
  canListen,
  collapsed,
  onOverflowChange,
}: {
  title: string
  text: string
  highlights?: string[]
  muted?: boolean
  canListen?: boolean
  collapsed: boolean
  onOverflowChange: (overflowing: boolean) => void
}) {
  const textRef = useRef<HTMLParagraphElement>(null)
  const words = text.trim().split(/\s+/).length

  // Le texte dépasse-t-il la hauteur repliée ? (recalculé si la largeur change)
  useEffect(() => {
    const el = textRef.current
    if (!el) return
    const observer = new ResizeObserver(() =>
      onOverflowChange(el.scrollHeight > COLLAPSED_HEIGHT + 24)
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [onOverflowChange])

  return (
    <Card>
      <CardHeader className="flex items-center justify-between">
        <CardTitle className="flex items-baseline gap-2">
          {title}
          <span className="text-xs font-normal text-muted-foreground">
            {words} words
          </span>
        </CardTitle>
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
        <div
          className={cn("relative", collapsed && "overflow-hidden")}
          style={collapsed ? { maxHeight: COLLAPSED_HEIGHT } : undefined}
        >
          <p
            ref={textRef}
            className={cn(
              "text-base leading-relaxed wrap-break-word whitespace-pre-wrap",
              muted && "text-muted-foreground"
            )}
          >
            {highlightText(text, highlights)}
          </p>
          {collapsed && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-card to-transparent" />
          )}
        </div>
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
  // Détail manquant : rien à barrer, seulement la phrase à ajouter
  if (!change.original.trim()) {
    return (
      <div className="flex items-start gap-2 text-base">
        <Plus className="mt-1 size-4 shrink-0 text-muted-foreground" />
        <span className="font-medium">{change.corrected}</span>
      </div>
    )
  }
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

const HIGHLIGHT =
  "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100"

// Surligne dans le texte chaque phrase de `phrases` qui s'y trouve
function highlightText(text: string, phrases: string[]) {
  const found = phrases
    .filter((p) => p.trim())
    .map((p) => ({ p, at: text.indexOf(p) }))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => a.at - b.at)
  if (found.length === 0) return text
  const parts: React.ReactNode[] = []
  let pos = 0
  for (const { p, at } of found) {
    if (at < pos) continue
    parts.push(text.slice(pos, at))
    parts.push(
      <mark key={at} className={cn("rounded px-0.5", HIGHLIGHT)}>
        {p}
      </mark>
    )
    pos = at + p.length
  }
  parts.push(text.slice(pos))
  return parts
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
  // Les détails de photo sont surlignés dans la version finale, pas listés ici
  const listed = changes.filter((c) => c.type !== "detail").length
  if (listed === 0) {
    return (
      <p className="text-muted-foreground">Nothing to correct. Well done!</p>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <h2 className="text-xl font-semibold tracking-tight">
        What changed ({listed})
      </h2>
      {(Object.keys(CHANGE_TYPES) as Change["type"][])
        .filter((type) => type !== "detail")
        .map((type) => {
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

type NoteItem = NonNullable<Doc<"writings">["noteItems"]>[number]

const PERSONAL_PILL =
  "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200"

function Notes({
  id,
  changes,
  items,
  onRemoveChange,
}: {
  id: Id<"writings">
  changes: Change[]
  items: NoteItem[]
  onRemoveChange: (index: number) => void
}) {
  const addPersonalNote = useMutation(api.writings.addPersonalNote)
  const removePersonalNote = useMutation(api.writings.removePersonalNote)
  const [draft, setDraft] = useState("")
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [toDelete, setToDelete] = useState<number | null>(null)

  const visible = items.filter((n) => n.kind === "personal" || changes[n.index])

  async function add() {
    if (!draft.trim() || adding) return
    setAdding(true)
    setError(null)
    try {
      await addPersonalNote({ id, text: draft })
      setDraft("")
    } catch {
      setError("Your note wasn't saved. Check your connection and try again.")
    } finally {
      setAdding(false)
    }
  }

  return (
    <section className="flex flex-col gap-6 rounded-2xl bg-muted/40 p-4 ring-1 ring-foreground/10 sm:p-6">
      <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
        <NotebookPen className="size-5" /> My notes
        <span className="text-sm font-normal text-muted-foreground">
          {visible.length}
        </span>
      </h2>

      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Click &ldquo;Add to notes&rdquo; on a correction above, or write your
          own note below.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {visible.map((item) => (
            <li
              key={`${item.kind}-${item.addedAt}`}
              className="flex items-start gap-3 rounded-xl bg-card p-4 ring-1 ring-foreground/10"
            >
              {item.kind === "change" ? (
                <>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div>
                      <TypePill type={changes[item.index].type} />
                    </div>
                    <ChangeLine change={changes[item.index]} />
                    <p className="text-sm text-muted-foreground">
                      {changes[item.index].explanation}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="shrink-0 text-muted-foreground"
                    onClick={() => onRemoveChange(item.index)}
                    aria-label={`Remove "${changes[item.index].corrected}" from my notes`}
                    title="Remove from my notes"
                  >
                    <X />
                  </Button>
                </>
              ) : (
                <>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div>
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-sm",
                          PERSONAL_PILL
                        )}
                      >
                        Personal
                      </span>
                    </div>
                    <p className="text-base leading-relaxed whitespace-pre-wrap">
                      {item.text}
                    </p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="shrink-0 text-muted-foreground"
                    onClick={() => setToDelete(item.addedAt)}
                    aria-label="Delete this personal note"
                    title="Delete this note"
                  >
                    <X />
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="new-note" className="font-medium">
          Add a personal note
        </Label>
        <Textarea
          id="new-note"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              add()
            }
          }}
          placeholder="Anything else you want to remember…"
          className="min-h-24 bg-card text-base leading-relaxed"
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            Tip: press ⌘ + Enter to add.
          </p>
          <Button onClick={add} disabled={!draft.trim() || adding}>
            <Plus data-icon="inline-start" />
            {adding ? "Adding…" : "Add note"}
          </Button>
        </div>
      </div>

      <AlertDialog
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this note?</AlertDialogTitle>
            <AlertDialogDescription>
              This personal note will be deleted for good. Unlike corrections,
              you won&apos;t be able to add it back.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                if (toDelete !== null)
                  removePersonalNote({ id, addedAt: toDelete })
                setToDelete(null)
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
