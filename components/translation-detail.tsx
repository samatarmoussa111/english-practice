"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  Send,
  Target,
  Volume2,
} from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { formatDate } from "@/lib/format"
import { scoreColor, totalScore } from "@/lib/score"
import { speak } from "@/lib/speech"
import { cn } from "@/lib/utils"

type Doc = NonNullable<FunctionReturnType<typeof api.translations.get>>
type Correction = NonNullable<Doc["correction"]>

const CHANGE_TYPES = {
  translation: {
    label: "Translation",
    className: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
  mistake: {
    label: "Mistake",
    className: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  },
  natural: {
    label: "More natural",
    className:
      "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  },
} as const

export function TranslationDetail({ id }: { id: string }) {
  const doc = useQuery(api.translations.get, { id })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-6 px-4 py-12">
      <Link
        href={
          doc?.status === "corrected"
            ? "/translation?view=history"
            : "/translation"
        }
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Daily translation
      </Link>

      {doc === undefined ? (
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      ) : doc === null ? (
        <p className="text-muted-foreground">
          This sentence doesn&apos;t exist.
        </p>
      ) : (
        <>
          <header className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              Translate into English
            </p>
            <h1
              lang="fr"
              className="text-2xl leading-snug font-semibold text-balance"
            >
              {doc.french}
            </h1>
          </header>

          {doc.status === "queued" ? (
            <p className="text-muted-foreground">
              This sentence will be available tomorrow.
            </p>
          ) : doc.status === "corrected" && doc.correction ? (
            <Corrected doc={doc} correction={doc.correction} />
          ) : (
            // key : repartir du texte enregistré si la phrase change
            <TranslateForm key={doc._id} doc={doc} />
          )}
        </>
      )}
    </main>
  )
}

// ---- Traduire (ou modifier tant que ce n'est pas corrigé) ----

function TranslateForm({ doc }: { doc: Doc }) {
  const submit = useMutation(api.translations.submit)
  const list = useQuery(api.translations.listNew)
  const [text, setText] = useState(doc.translation ?? "")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const pending = doc.status === "pending"
  const unchanged = text.trim() === (doc.translation ?? "")

  // La phrase suivante encore à traduire
  const next = list?.sentences.find(
    (s) => s._id !== doc._id && s.status === "new"
  )

  async function send(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await submit({ id: doc._id, translation: text })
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
    <form onSubmit={send} className="flex flex-col gap-3">
      <Textarea
        lang="en"
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Your English translation…"
        rows={4}
        autoFocus={!pending}
        spellCheck={false}
      />
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving || !text.trim() || unchanged}>
          <Send data-icon="inline-start" />
          {pending ? "Update my translation" : "Send for correction"}
        </Button>
        {pending && (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-4" /> Sent. It will be corrected tonight.
          </span>
        )}
      </div>
      {pending && next && (
        <Link
          href={`/translation/${next._id}`}
          className={cn(buttonVariants({ variant: "outline" }), "w-fit")}
        >
          Next sentence <ArrowRight data-icon="inline-end" />
        </Link>
      )}
    </form>
  )
}

// ---- La correction ----

function Corrected({ doc, correction }: { doc: Doc; correction: Correction }) {
  const c = correction
  const total = totalScore(c.score)

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="flex flex-col gap-4">
          <Field label="Your translation">
            <p lang="en" className="text-lg">
              {doc.translation}
            </p>
          </Field>
          {c.perfect ? (
            <p className="flex items-center gap-2 font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-5" /> Perfect: nothing to correct.
            </p>
          ) : (
            <Field label="Corrected version">
              <div className="flex items-start gap-2">
                <p lang="en" className="flex-1 text-lg font-medium">
                  {c.finalText}
                </p>
                <ListenButton text={c.finalText} />
              </div>
            </Field>
          )}
          {doc.correctedAt && (
            <p className="text-xs text-muted-foreground">
              Corrected {formatDate(doc.correctedAt)}
            </p>
          )}
        </CardContent>
      </Card>

      <Section icon={<Target className="size-4" />} title="The challenge">
        <p className="font-medium">{c.challenge.title}</p>
        <Prose text={c.challenge.explanation} />
      </Section>

      {c.changes.length > 0 && (
        <Section title="Changes">
          <ul className="flex flex-col gap-3">
            {c.changes.map((ch, i) => (
              <li key={i} className="flex flex-col gap-1.5">
                <Badge
                  className={cn(
                    "w-fit border-transparent",
                    CHANGE_TYPES[ch.type].className
                  )}
                >
                  {CHANGE_TYPES[ch.type].label}
                </Badge>
                <p lang="en">
                  <span className="text-rose-600 line-through decoration-1 dark:text-rose-400">
                    {ch.original}
                  </span>{" "}
                  →{" "}
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                    {ch.corrected}
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">
                  {ch.explanation}
                </p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {c.alternatives.length > 0 && (
        <Section title="Other ways to say it">
          <ul className="flex flex-col gap-4">
            {c.alternatives.map((a, i) => (
              <li key={i} className="flex flex-col gap-1.5">
                <p lang="en" className="text-sm font-medium italic">
                  {a.part}
                </p>
                <ul className="flex flex-col gap-1.5 border-l-2 border-primary/30 pl-3">
                  {a.options.map((o) => (
                    <li key={o.text} className="flex items-start gap-2">
                      <div className="flex-1">
                        <p lang="en">{o.text}</p>
                        {o.note && (
                          <p className="text-sm text-muted-foreground">
                            {o.note}
                          </p>
                        )}
                      </div>
                      <ListenButton text={o.text} />
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {c.worthKnowing.length > 0 && (
        <Section icon={<Lightbulb className="size-4" />} title="Worth knowing">
          <ul className="flex flex-col gap-4">
            {c.worthKnowing.map((w, i) => (
              <li key={i} className="flex flex-col gap-1">
                <p className="font-medium">{w.title}</p>
                <Prose text={w.explanation} />
                {w.examples && w.examples.length > 0 && (
                  <ul className="mt-1 flex flex-col gap-1">
                    {w.examples.map((ex) => (
                      <li
                        key={ex}
                        lang="en"
                        className="text-sm text-muted-foreground italic"
                      >
                        {ex}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Score">
        <div className="flex items-baseline gap-3">
          <span
            className={cn(
              "text-4xl font-semibold tabular-nums",
              scoreColor(total)
            )}
          >
            {total}%
          </span>
          <span className="text-muted-foreground">
            {(total / 10).toFixed(1)}/10
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {(
            [
              ["Meaning", c.score.meaning, 40],
              ["Grammar", c.score.grammar, 30],
              ["Natural", c.score.natural, 30],
            ] as const
          ).map(([label, value, weight]) => (
            <li key={label} className="flex items-center gap-3 text-sm">
              <span className="w-32 shrink-0">
                {label}{" "}
                <span className="text-muted-foreground">({weight}%)</span>
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${value}%` }}
                />
              </div>
              <span className="w-10 text-right tabular-nums">{value}%</span>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-xs font-medium text-muted-foreground uppercase">
        {label}
      </p>
      {children}
    </div>
  )
}

function Section({
  title,
  icon,
  children,
}: {
  title: string
  icon?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  )
}

// Texte d'explication : *italique* pour les exemples, **gras** pour les mots clés
function Prose({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return (
    <p className="text-sm leading-relaxed">
      {parts.map((p, i) =>
        p.startsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : p.startsWith("*") ? (
          <em key={i} lang="en">
            {p.slice(1, -1)}
          </em>
        ) : (
          p
        )
      )}
    </p>
  )
}

function ListenButton({ text }: { text: string }) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Listen"
      onClick={() => speak(text)}
    >
      <Volume2 />
    </Button>
  )
}
