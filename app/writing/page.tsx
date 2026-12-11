"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeft, History, Send, Sparkles } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { TranslateChat } from "@/components/translate-chat"

export default function WritingPage() {
  const router = useRouter()
  const subjects = useQuery(api.writings.listSubjects)
  const create = useMutation(api.writings.create)

  const [subject, setSubject] = useState("")
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  function generateSubject() {
    if (!subjects || subjects.length === 0) return
    const others = subjects.filter((s) => s !== subject)
    const pool = others.length > 0 ? others : subjects
    setSubject(pool[Math.floor(Math.random() * pool.length)])
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    setSending(true)
    try {
      const id = await create({ subject, original: text })
      router.push(`/writing/${id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.")
      setSending(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 pt-12 pb-28">
      <header className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Home
          </Link>
          <Link
            href="/writing/history"
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <History className="size-4" /> History
          </Link>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Writing</h1>
          <p className="text-muted-foreground">
            Write in English. When you don&apos;t know how to say something,
            write it in French and keep going.
          </p>
        </div>
      </header>

      <form onSubmit={submit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="subject">Subject</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="What do you want to write about?"
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={generateSubject}
              disabled={!subjects || subjects.length === 0}
            >
              <Sparkles data-icon="inline-start" />
              Generate writing subject
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="text">Your text</Label>
          <Textarea
            id="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Start writing here…"
            className="min-h-72 text-base leading-relaxed"
          />
          <p className="text-right text-sm text-muted-foreground">
            {words} {words === 1 ? "word" : "words"}
          </p>
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          type="submit"
          size="lg"
          disabled={sending || !subject.trim() || !text.trim()}
        >
          <Send data-icon="inline-start" />
          {sending ? "Sending…" : "Submit for correction"}
        </Button>
      </form>
      <TranslateChat />
    </main>
  )
}
