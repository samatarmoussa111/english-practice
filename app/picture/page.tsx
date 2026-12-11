"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeft, History, Send, Shuffle } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { TranslateChat } from "@/components/translate-chat"

const TIPS = [
  "Name every object you can see.",
  "Say what the people are doing.",
  "Describe colours, places and the weather.",
  "Say how the picture makes you feel and what it reminds you of.",
]

export default function PicturePage() {
  const router = useRouter()
  const pictures = useQuery(api.descriptions.listPictures)
  const create = useMutation(api.descriptions.create)

  // Photo tirée au hasard (nombre entre 0 et 1, converti en position)
  const [seed, setSeed] = useState(() => Math.random())
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const index = pictures?.length ? Math.floor(seed * pictures.length) : -1
  const picture = index >= 0 ? pictures![index] : null
  const words = text.trim() ? text.trim().split(/\s+/).length : 0

  function anotherPicture() {
    if (!pictures || pictures.length < 2) return
    let next = seed
    while (Math.floor(next * pictures.length) === index) next = Math.random()
    setSeed(next)
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!picture) return
    setError(null)
    setSending(true)
    try {
      const id = await create({ slug: picture.slug, original: text })
      router.push(`/picture/${id}`)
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
            href="/picture/history"
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <History className="size-4" /> History
          </Link>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Describe a picture
          </h1>
          <p className="text-muted-foreground">
            Describe everything you see, in as much detail as you can. When
            you&apos;re stuck, write in French and keep going.
          </p>
        </div>
      </header>

      <div className="flex flex-col gap-3">
        <Card className="gap-0 overflow-hidden py-0">
          <div className="relative aspect-[3/2] bg-muted">
            {picture && (
              <Image
                key={picture.slug}
                src={picture.image}
                alt={picture.title}
                fill
                priority
                sizes="(min-width: 672px) 640px, 100vw"
                className="object-contain"
              />
            )}
          </div>
        </Card>
        <div className="flex items-center justify-between gap-2">
          <p className="font-medium">{picture?.title ?? " "}</p>
          <Button
            type="button"
            variant="outline"
            onClick={anotherPicture}
            disabled={!pictures || pictures.length < 2 || sending}
          >
            <Shuffle data-icon="inline-start" />
            Another picture
          </Button>
        </div>
      </div>

      <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
        {TIPS.map((tip) => (
          <li key={tip}>• {tip}</li>
        ))}
      </ul>

      <form onSubmit={submit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Label htmlFor="text">Your description</Label>
          <Textarea
            id="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="In this picture, I can see…"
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
          disabled={sending || !picture || !text.trim()}
        >
          <Send data-icon="inline-start" />
          {sending ? "Sending…" : "Submit for correction"}
        </Button>
      </form>
      <TranslateChat />
    </main>
  )
}
