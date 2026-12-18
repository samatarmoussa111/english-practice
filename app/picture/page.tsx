"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeft, History, Send, Shuffle } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
  // Seulement les photos pas encore décrites
  const data = useQuery(api.descriptions.listPictures)
  const pictures = data?.available
  const create = useMutation(api.descriptions.create)

  // Photo tirée au hasard (nombre entre 0 et 1, converti en position)
  const [seed, setSeed] = useState(() => Math.random())
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  // Photo envoyée : on la garde affichée pendant le passage à la correction
  // (elle disparaît de la liste dès qu'elle est enregistrée)
  const [sent, setSent] = useState<NonNullable<typeof pictures>[number] | null>(
    null
  )

  const index = pictures?.length ? Math.floor(seed * pictures.length) : -1
  const picture = sent ?? (index >= 0 ? pictures![index] : null)
  const allDone = data !== undefined && data.available.length === 0 && !sent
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
    setSent(picture)
    try {
      const id = await create({ slug: picture.slug, original: text })
      router.push(`/picture/${id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.")
      setSending(false)
      setSent(null)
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

      {allDone ? (
        <Card>
          <CardContent className="flex flex-col items-start gap-4">
            <p className="text-lg font-medium">
              You&apos;ve described all {data.total} pictures. Well done!
            </p>
            <p className="text-muted-foreground">
              New pictures are coming soon. Meanwhile, you can read your
              corrections again.
            </p>
            <Link href="/picture/history" className={buttonVariants()}>
              <History data-icon="inline-start" /> My descriptions
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            <Card className="gap-0 overflow-hidden py-0">
              {/* Le cadre prend la forme de la photo (pas de bandes vides) */}
              {picture ? (
                <Image
                  key={picture.slug}
                  src={picture.image}
                  alt={picture.title}
                  width={1600}
                  height={1067}
                  priority
                  sizes="(min-width: 672px) 640px, 100vw"
                  className="h-auto w-full bg-muted"
                />
              ) : (
                <div className="aspect-[3/2] animate-pulse bg-muted" />
              )}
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
        </>
      )}
      <TranslateChat />
    </main>
  )
}
