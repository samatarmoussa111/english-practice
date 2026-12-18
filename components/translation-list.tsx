"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeft, ChevronRight, Plus, Trash2, User } from "lucide-react"

import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { formatDate } from "@/lib/format"
import { scoreColor } from "@/lib/score"
import { cn } from "@/lib/utils"

export function TranslationList({ view }: { view: "new" | "history" }) {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <Link
          href="/"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Home
        </Link>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Daily translation
          </h1>
          <p className="text-muted-foreground">
            Five French sentences a day. Translate them into natural English,
            and get them corrected every night.
          </p>
        </div>
      </header>

      <nav className="flex w-fit gap-1 rounded-xl bg-muted p-1">
        {(
          [
            ["new", "New", "/translation"],
            ["history", "History", "/translation?view=history"],
          ] as const
        ).map(([id, label, href]) => (
          <Link
            key={id}
            href={href}
            aria-current={view === id ? "page" : undefined}
            className={cn(
              "rounded-lg px-4 py-1.5 text-sm transition-colors",
              view === id
                ? "bg-background font-medium shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </Link>
        ))}
      </nav>

      {view === "new" ? <NewList /> : <HistoryList />}
    </main>
  )
}

function NewList() {
  const data = useQuery(api.translations.listNew)

  if (data === undefined) return <Skeleton />

  return (
    <div className="flex flex-col gap-8">
      {data.sentences.length === 0 ? (
        <p className="text-muted-foreground">
          No sentences yet. New ones arrive every night.
        </p>
      ) : (
        <ol className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
          {data.sentences.map((s, i) => (
            <li key={s._id}>
              <Link
                href={`/translation/${s._id}`}
                className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-muted/50"
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <p lang="fr" className="font-medium">
                    {s.french}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {s.status === "pending" && (
                      <Badge variant="outline">Waiting for correction</Badge>
                    )}
                    {s.source === "me" && <MineBadge />}
                  </div>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ol>
      )}

      <AddOwn queued={data.queued} freeTonight={data.freeTonight} />
    </div>
  )
}

function MineBadge() {
  return (
    <span className="flex items-center gap-1 text-xs text-muted-foreground">
      <User className="size-3" /> Your sentence
    </span>
  )
}

function AddOwn({
  queued,
  freeTonight,
}: {
  queued: { _id: Id<"translations">; french: string }[]
  freeTonight: number
}) {
  const addOwn = useMutation(api.translations.addOwn)
  const removeQueued = useMutation(api.translations.removeQueued)
  const [french, setFrench] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function add(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await addOwn({ french })
      setFrench("")
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message.replace(/^.*Uncaught Error: /, "").split("\n")[0]
          : "Something went wrong."
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">Add your own sentence</h2>
        <p className="text-sm text-muted-foreground">
          A French sentence you&apos;d like to be able to say. Your sentences
          wait in line and always come before mine.
        </p>
      </div>
      <form onSubmit={add} className="flex flex-col gap-2">
        <Textarea
          lang="fr"
          value={french}
          onChange={(e) => setFrench(e.target.value)}
          placeholder="Ex. : Je n'ai pas eu le temps de passer à la banque."
          rows={2}
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          className="w-fit"
          disabled={saving || !french.trim()}
        >
          <Plus data-icon="inline-start" /> Add
        </Button>
      </form>

      {queued.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-medium">
              Waiting list ({queued.length})
            </p>
            <p className="text-xs text-muted-foreground">
              Every night, your sentences fill the free spots in New, in this
              order.
            </p>
          </div>
          <ol className="flex flex-col gap-1">
            {queued.map((q, i) => (
              <li
                key={q._id}
                className="flex items-center gap-3 rounded-lg bg-muted/60 px-3 py-2"
              >
                <span className="w-5 shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                  {i + 1}.
                </span>
                <span lang="fr" className="flex-1 text-sm">
                  {q.french}
                </span>
                {i < freeTonight && <Badge variant="secondary">Tomorrow</Badge>}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Remove this sentence"
                  onClick={() => removeQueued({ id: q._id })}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  )
}

function HistoryList() {
  const history = useQuery(api.translations.listHistory)

  if (history === undefined) return <Skeleton />
  if (history.length === 0) {
    return (
      <p className="text-muted-foreground">
        No corrected sentences yet. Translate the new ones, and they&apos;ll
        show up here once they&apos;re corrected.
      </p>
    )
  }

  const scores = history.flatMap((h) => (h.score === null ? [] : [h.score]))
  const average = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null

  return (
    <div className="flex flex-col gap-4">
      {average !== null && (
        <p className="text-sm text-muted-foreground">
          {history.length} sentence{history.length > 1 ? "s" : ""} · average
          score{" "}
          <span className={cn("font-semibold", scoreColor(average))}>
            {average}%
          </span>
        </p>
      )}
      <ul className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
        {history.map((h) => (
          <li key={h._id}>
            <Link
              href={`/translation/${h._id}`}
              className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p lang="fr" className="font-medium">
                  {h.french}
                </p>
                <p lang="en" className="truncate text-sm text-muted-foreground">
                  {h.translation}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatDate(h.correctedAt)}
                </p>
              </div>
              {h.score !== null && (
                <span
                  className={cn(
                    "text-lg font-semibold tabular-nums",
                    scoreColor(h.score)
                  )}
                >
                  {h.score}%
                </span>
              )}
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-2">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  )
}
