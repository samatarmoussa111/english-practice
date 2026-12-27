"use client"

import { useRef, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import { ChevronRight, Plus } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { BackLink } from "@/components/back-link"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

export function CatchList() {
  const catches = useQuery(api.catches.list)

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href="/" label="Home" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">My catches</h1>
          <p className="text-muted-foreground">
            Heard something you like? Keep it here, and find out when to use it
            yourself.
          </p>
        </div>
      </header>

      <CatchForm />

      {catches === undefined ? (
        <div className="h-48 animate-pulse rounded-xl bg-muted" />
      ) : catches.length === 0 ? (
        <p className="text-muted-foreground">Nothing caught yet.</p>
      ) : (
        <ul className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
          {catches.map((c) => (
            <li key={c._id}>
              <Link
                href={`/catches/${c._id}`}
                className="flex items-center gap-3 px-4 py-4 transition-colors hover:bg-muted/50"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span lang="en" className="font-medium break-words">
                    {c.text}
                  </span>
                  {c.title && c.title !== c.text && (
                    <span lang="en" className="text-sm text-muted-foreground">
                      {c.title}
                    </span>
                  )}
                </div>
                {c.status === "pending" && (
                  <Badge variant="outline">Waiting</Badge>
                )}
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

function CatchForm() {
  const add = useMutation(api.catches.add)
  const [text, setText] = useState("")
  const [note, setNote] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const textRef = useRef<HTMLInputElement>(null)

  async function send(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSaving(true)
    try {
      await add({ text, note })
      setText("")
      setNote("")
      textRef.current?.focus()
    } catch {
      setError("Couldn't save it. Try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <form
      onSubmit={send}
      className="flex flex-col gap-4 rounded-xl border p-4"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="catch-text">What I want to keep</Label>
        <Input
          id="catch-text"
          ref={textRef}
          lang="en"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="we might as well walk"
          maxLength={500}
          spellCheck={false}
          autoComplete="off"
          className="h-10"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="catch-note">
          Why{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Textarea
          id="catch-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Where you heard it, what you don't get, why you like it…"
          maxLength={1000}
          rows={2}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={saving || !text.trim()}
        className="h-10 w-full sm:w-fit"
      >
        <Plus data-icon="inline-start" /> Keep it
      </Button>
    </form>
  )
}
