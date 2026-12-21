"use client"

import { useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { CheckCircle2, Clock, Lock, Send } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Prose } from "@/components/prose"
import { cn } from "@/lib/utils"

type Conversation = NonNullable<
  FunctionReturnType<typeof api.grammar.getConversation>
>
type Cover = { key: string; title: string; href: string }

// Position de chaque réplique "you" parmi les réponses (-1 pour "them")
function answerIndexes(lines: Conversation["lines"]) {
  return lines.map((l, i) =>
    l.speaker === "you"
      ? lines.slice(0, i).filter((x) => x.speaker === "you").length
      : -1
  )
}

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

export function FinalConversation({
  title,
  conversationKey,
  covers,
}: {
  title: string
  conversationKey: string
  covers: Cover[]
}) {
  const conv = useQuery(api.grammar.getConversation, { key: conversationKey })

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {conv && (
          <p className="text-muted-foreground italic">{conv.situation}</p>
        )}
      </header>

      {conv === undefined ? (
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      ) : conv === null ? (
        <Locked covers={covers} />
      ) : (
        <>
          {conv.status === "corrected" && conv.correction ? (
            <Corrected conv={conv} />
          ) : (
            <AnswerForm key={conv._id} conv={conv} />
          )}
          <Reminder covers={covers} />
        </>
      )}
    </>
  )
}

// ---- Pas encore écrite ----

function Locked({ covers }: { covers: Cover[] }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl border p-6">
      <p className="flex items-center gap-2 font-medium">
        <Lock className="size-4" /> Not written yet
      </p>
      <p className="text-muted-foreground">
        Read these stories and add your takeaways. Then ask Claude to write
        this conversation. You&apos;ll answer as Ibrahim.
      </p>
      <ul className="flex flex-col gap-1">
        {covers.map((c) => (
          <li key={c.key}>
            <Link href={c.href} className="text-primary hover:underline">
              {c.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

// ---- Rappel des takeaways des 4 stories ----

function Reminder({ covers }: { covers: Cover[] }) {
  const lists = useQuery(api.grammar.listTakeawaysFor, {
    stories: covers.map((c) => c.key),
  })
  const filled = lists?.filter((l) => l.texts.length > 0) ?? []
  if (filled.length === 0) return null

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">My takeaways</h2>
      {filled.map((l) => (
        <div key={l.story} className="flex flex-col gap-1.5">
          <p className="text-xs font-medium text-muted-foreground uppercase">
            {covers.find((c) => c.key === l.story)?.title}
          </p>
          <ul className="flex flex-wrap gap-1.5">
            {l.texts.map((t) => (
              <li key={t}>
                <Badge variant="secondary" lang="en">
                  {t}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

// ---- Répondre (ou modifier tant que ce n'est pas corrigé) ----

function AnswerForm({ conv }: { conv: Conversation }) {
  const submit = useMutation(api.grammar.submitAnswers)
  const count = conv.lines.filter((l) => l.speaker === "you").length
  const [answers, setAnswers] = useState<string[]>(
    conv.answers ?? Array(count).fill("")
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const pending = conv.status === "pending"
  const complete = answers.every((a) => a.trim())
  const unchanged =
    JSON.stringify(answers.map((a) => a.trim())) ===
    JSON.stringify(conv.answers ?? [])

  async function send(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await submit({ key: conv.key, answers })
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

  const indexes = answerIndexes(conv.lines)
  return (
    <form onSubmit={send} className="flex flex-col gap-4">
      {conv.lines.map((line, i) => {
        if (line.speaker === "them") {
          return <Them key={i} text={line.text} />
        }
        const index = indexes[i]
        return (
          <div key={i} className="flex flex-col items-end gap-1">
            <Textarea
              lang="en"
              aria-label={`Your answer ${index + 1}`}
              value={answers[index]}
              onChange={(e) =>
                setAnswers((prev) =>
                  prev.map((a, j) => (j === index ? e.target.value : a))
                )
              }
              placeholder="Ibrahim says…"
              rows={2}
              spellCheck={false}
              className="w-[90%] rounded-2xl rounded-br-sm bg-primary/5"
            />
            {line.hint && (
              <p className="text-xs text-muted-foreground">{line.hint}</p>
            )}
          </div>
        )
      })}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={saving || !complete || unchanged}>
          <Send data-icon="inline-start" />
          {pending ? "Update my answers" : "Send for correction"}
        </Button>
        {pending && (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Clock className="size-4" /> Sent. It will be corrected tonight.
          </span>
        )}
      </div>
    </form>
  )
}

// ---- La correction ----

function Corrected({ conv }: { conv: Conversation }) {
  const c = conv.correction!
  const indexes = answerIndexes(conv.lines)

  return (
    <div className="flex flex-col gap-6">
      {c.takeawaysUsed.length > 0 && (
        <section className="flex flex-col gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <h2 className="flex items-center gap-2 font-semibold">
            <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
            Takeaways you used
          </h2>
          <ul className="flex flex-wrap gap-1.5">
            {c.takeawaysUsed.map((t) => (
              <li key={t}>
                <Badge variant="secondary" lang="en">
                  {t}
                </Badge>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-col gap-4">
        {conv.lines.map((line, i) => {
          if (line.speaker === "them") {
            return <Them key={i} text={line.text} />
          }
          const n = indexes[i]
          const answer = conv.answers?.[n] ?? ""
          const fix = c.answers[n]
          const perfect = fix.changes.length === 0
          return (
            <div key={i} className="flex flex-col items-end gap-2">
              <div className="flex w-[90%] flex-col gap-2 rounded-2xl rounded-br-sm border bg-primary/5 p-3">
                {perfect ? (
                  <>
                    <p lang="en">{answer}</p>
                    <p className="flex items-center gap-1.5 text-sm text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="size-4" /> Perfect
                    </p>
                  </>
                ) : (
                  <>
                    <p
                      lang="en"
                      className="text-sm text-muted-foreground line-through decoration-1"
                    >
                      {answer}
                    </p>
                    <p lang="en" className="font-medium">
                      {fix.finalText}
                    </p>
                  </>
                )}
              </div>
              {!perfect && (
                <ul className="flex w-[90%] flex-col gap-3">
                  {fix.changes.map((ch, j) => (
                    <li key={j} className="flex flex-col gap-1">
                      <Badge
                        className={cn(
                          "w-fit border-transparent",
                          CHANGE_TYPES[ch.type].className
                        )}
                      >
                        {CHANGE_TYPES[ch.type].label}
                      </Badge>
                      <p lang="en" className="text-sm">
                        <span className="text-rose-600 line-through decoration-1 dark:text-rose-400">
                          {ch.original}
                        </span>{" "}
                        →{" "}
                        <span className="font-medium text-emerald-700 dark:text-emerald-400">
                          {ch.corrected}
                        </span>
                      </p>
                      <Prose
                        text={ch.explanation}
                        className="text-muted-foreground"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function Them({ text }: { text: string }) {
  return (
    <p
      lang="en"
      className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm bg-muted px-4 py-2.5"
    >
      {text}
    </p>
  )
}
