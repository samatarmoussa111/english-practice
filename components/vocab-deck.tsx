"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useQuery } from "convex/react"
import { ArrowLeft, Eye, Shuffle, Volume2 } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

type Word = {
  slug: string
  word: string
  definition: string
  examples: string[]
  image: string
}

// 0 = image only, 1 = + word, 2 = + definition, 3 = + examples
const REVEAL_LABELS = ["Reveal the word", "Reveal the definition", "Reveal examples"]

export function VocabDeck({ themeSlug }: { themeSlug: string }) {
  const theme = useQuery(api.vocab.getTheme, { slug: themeSlug })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-xl flex-col gap-6 px-4 py-8">
      <Link
        href="/vocab"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> All lists
      </Link>

      {theme === undefined ? (
        <div className="aspect-[4/3] animate-pulse rounded-xl bg-muted" />
      ) : theme === null || theme.words.length === 0 ? (
        <p className="text-muted-foreground">This list doesn&apos;t exist.</p>
      ) : (
        <>
          <h1 className="text-2xl font-semibold tracking-tight">
            {theme.title}
          </h1>
          <Deck words={theme.words} />
        </>
      )}
    </main>
  )
}

function shuffle(length: number, avoidFirst?: number) {
  const order = Array.from({ length }, (_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  // Ne pas remontrer tout de suite le dernier mot du tour précédent
  if (length > 1 && order[0] === avoidFirst) {
    ;[order[0], order[1]] = [order[1], order[0]]
  }
  return order
}

function Deck({ words }: { words: Word[] }) {
  // Un « tour » = les mots dans un ordre aléatoire, sans répétition
  const [order, setOrder] = useState(() => shuffle(words.length))
  const [position, setPosition] = useState(0)
  const [step, setStep] = useState(0)

  const current = words[order[position] % words.length]
  const seen = position + 1

  function next() {
    if (position + 1 < order.length) {
      setPosition(position + 1)
    } else {
      setOrder(shuffle(words.length, order[position]))
      setPosition(0)
    }
    setStep(0)
  }

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = "en-US"
    utterance.rate = 0.9
    const voice = window.speechSynthesis
      .getVoices()
      .find((v) => v.lang === "en-US")
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  }

  return (
    <div className="flex flex-col gap-4">
      <Card className="gap-0 py-0">
        <div className="relative aspect-[4/3] bg-muted">
          <Image
            key={current.slug}
            src={current.image}
            alt={step >= 1 ? current.word : "Mystery object: what is it?"}
            fill
            priority
            sizes="(min-width: 640px) 576px, 100vw"
            className="object-contain"
          />
        </div>

        <CardContent className="flex flex-col gap-4 py-6" aria-live="polite">
          {step >= 1 ? (
            <div className="flex items-center justify-between gap-2">
              <p className="text-3xl font-semibold tracking-tight">
                {current.word}
              </p>
              <Button
                variant="outline"
                size="icon-lg"
                onClick={() => speak(current.word)}
                aria-label={`Pronounce "${current.word}"`}
              >
                <Volume2 />
              </Button>
            </div>
          ) : (
            <p className="text-center text-muted-foreground">
              What is this object called in English?
            </p>
          )}

          {step >= 2 && (
            <div className="flex items-start justify-between gap-2">
              <p className="text-base leading-relaxed">{current.definition}</p>
              <SpeakButton
                label="Listen to the definition"
                onClick={() => speak(current.definition)}
              />
            </div>
          )}

          {step >= 3 && (
            <ul className="flex flex-col gap-2 border-t pt-4">
              {current.examples.map((example, i) => (
                <li
                  key={example}
                  className="flex items-start justify-between gap-2"
                >
                  <span className="text-base leading-relaxed text-muted-foreground italic">
                    “{example}”
                  </span>
                  <SpeakButton
                    label={`Listen to example ${i + 1}`}
                    onClick={() => speak(example)}
                  />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button
          size="lg"
          className="flex-1"
          onClick={() => setStep((s) => Math.min(s + 1, 3))}
          disabled={step >= 3}
        >
          <Eye data-icon="inline-start" />
          {step < 3 ? REVEAL_LABELS[step] : "Everything revealed"}
        </Button>
        <Button size="lg" variant="outline" className="flex-1" onClick={next}>
          <Shuffle data-icon="inline-start" />
          Random
        </Button>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        {seen} / {words.length} seen this round
      </p>
    </div>
  )
}

function SpeakButton({
  label,
  onClick,
}: {
  label: string
  onClick: () => void
}) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      className="shrink-0 text-muted-foreground"
      onClick={onClick}
      aria-label={label}
      title={label}
    >
      <Volume2 />
    </Button>
  )
}
