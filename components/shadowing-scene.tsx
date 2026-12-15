"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Mic,
  Play,
  RotateCcw,
  Snail,
  Square,
  Volume2,
} from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { compareWords, type WordResult } from "@/lib/compare"
import { speak, type Voice } from "@/lib/speech"
import { useRecorder } from "@/lib/use-recorder"
import { cn } from "@/lib/utils"

type SceneData = NonNullable<FunctionReturnType<typeof api.shadowing.getScene>>
type Line = Extract<SceneData["dialogue"][number], { type: "line" }>
type Kind = SceneData["takeaway"][number]["kind"]
function say(text: string, rate: number, v: Voice) {
  return speak(text, rate, v)
}

const STEPS = [
  { id: "dialogue", label: "Dialogue" },
  { id: "another", label: "Another way to say it" },
  { id: "takeaway", label: "Language takeaway" },
  { id: "shadowing", label: "Shadowing" },
] as const
type Step = (typeof STEPS)[number]["id"]

const KINDS: { kind: Kind; label: string; className: string }[] = [
  {
    kind: "object",
    label: "Objects & nouns",
    className: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
  {
    kind: "adjective",
    label: "Adjectives",
    className:
      "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  },
  {
    kind: "phrasal",
    label: "Phrasal verbs",
    className:
      "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
  },
  {
    kind: "expression",
    label: "Useful expressions",
    className:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  },
  {
    kind: "grammar",
    label: "Grammar to watch",
    className: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
  },
]

export function ShadowingScene({
  category,
  scene: sceneSlug,
}: {
  category: string
  scene: string
}) {
  const scene = useQuery(api.shadowing.getScene, { category, scene: sceneSlug })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-6 px-4 py-12">
      <Link
        href={`/shadowing/${category}`}
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {scene?.category.title ?? "Back"}
      </Link>

      {scene === undefined ? (
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      ) : scene === null ? (
        <p className="text-muted-foreground">This scene doesn&apos;t exist.</p>
      ) : (
        // key : repartir de zéro quand on change de scène
        <Scene key={scene._id} scene={scene} />
      )}
    </main>
  )
}

function Scene({ scene }: { scene: SceneData }) {
  const [step, setStep] = useState<Step>("dialogue")
  const lines = scene.dialogue.filter((d): d is Line => d.type === "line")
  // Une voix différente pour chaque personnage
  const speakers = [...new Set(lines.map((l) => l.speaker))]
  // Chaque personnage garde sa voix d'une scène à l'autre
  const voiceOf = (speaker: string): Voice => {
    const c = scene.characters.find((ch) => ch.name === speaker)
    return c
      ? { gender: c.gender, index: c.voice, pitch: c.pitch }
      : { index: speakers.indexOf(speaker) }
  }
  const stepIndex = STEPS.findIndex((s) => s.id === step)

  function goTo(s: Step) {
    window.speechSynthesis?.cancel()
    setStep(s)
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">{scene.title}</h1>
        <p className="leading-relaxed text-muted-foreground">{scene.scene}</p>
        {scene.characters.length > 0 && (
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">In this scene: </span>
            {scene.characters.map((c) => c.name).join(", ")}
          </p>
        )}
      </header>

      <nav className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
        {STEPS.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => goTo(s.id)}
            aria-current={step === s.id ? "step" : undefined}
            className={cn(
              "shrink-0 rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-colors",
              step === s.id
                ? "bg-background font-medium shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {i + 1}. {s.label}
          </button>
        ))}
      </nav>

      {step === "dialogue" && <Dialogue scene={scene} voiceOf={voiceOf} />}
      {step === "another" && <AnotherWay lines={lines} voiceOf={voiceOf} />}
      {step === "takeaway" && <Takeaway scene={scene} />}
      {step === "shadowing" && (
        <Shadowing scene={scene} lines={lines} voiceOf={voiceOf} />
      )}

      {step !== "shadowing" && (
        <div className="flex justify-between gap-2">
          {stepIndex > 0 ? (
            <Button
              variant="ghost"
              onClick={() => goTo(STEPS[stepIndex - 1].id)}
            >
              <ArrowLeft data-icon="inline-start" />
              {STEPS[stepIndex - 1].label}
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={() => goTo(STEPS[stepIndex + 1].id)}>
            {STEPS[stepIndex + 1].label}
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      )}
    </>
  )
}

// ---- 1. Dialogue ----

function Dialogue({
  scene,
  voiceOf,
}: {
  scene: SceneData
  voiceOf: (speaker: string) => Voice
}) {
  const [playing, setPlaying] = useState<number | null>(null)
  const stopRef = useRef(false)

  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  async function playFrom(start: number) {
    stopRef.current = false
    for (let i = start; i < scene.dialogue.length; i++) {
      const d = scene.dialogue[i]
      if (d.type !== "line") continue
      if (stopRef.current) break
      setPlaying(i)
      await say(d.text, 0.9, voiceOf(d.speaker))
    }
    setPlaying(null)
  }

  async function playOne(i: number, line: Line) {
    stopRef.current = true
    window.speechSynthesis?.cancel()
    setPlaying(i)
    await say(line.text, 0.9, voiceOf(line.speaker))
    setPlaying((p) => (p === i ? null : p))
  }

  function stop() {
    stopRef.current = true
    window.speechSynthesis?.cancel()
    setPlaying(null)
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div>
          {playing === null ? (
            <Button variant="outline" onClick={() => playFrom(0)}>
              <Play data-icon="inline-start" /> Play the whole dialogue
            </Button>
          ) : (
            <Button variant="outline" onClick={stop}>
              <Square data-icon="inline-start" /> Stop
            </Button>
          )}
        </div>
        <div className="flex flex-col gap-3">
          {scene.dialogue.map((d, i) =>
            d.type === "action" ? (
              <p key={i} className="text-sm text-muted-foreground italic">
                {d.text}
              </p>
            ) : (
              <button
                key={i}
                type="button"
                onClick={() => playOne(i, d)}
                className={cn(
                  "-mx-2 flex flex-col gap-0.5 rounded-lg px-2 py-1 text-left transition-colors hover:bg-muted/60",
                  playing === i && "bg-primary/10"
                )}
              >
                <span className="text-xs font-medium text-muted-foreground">
                  {d.speaker}
                </span>
                <span lang="en" className="text-lg leading-snug">
                  {d.text}
                </span>
              </button>
            )
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Tap a line to hear it on its own.
        </p>
      </CardContent>
    </Card>
  )
}

// ---- 2. Another way to say it ----

function AnotherWay({
  lines,
  voiceOf,
}: {
  lines: Line[]
  voiceOf: (speaker: string) => Voice
}) {
  useEffect(() => () => window.speechSynthesis?.cancel(), [])

  function sayAs(text: string, speaker: string) {
    window.speechSynthesis?.cancel()
    say(text, 0.9, voiceOf(speaker))
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        Each line from the dialogue, then other natural ways an American would
        say the same thing.
      </p>
      {lines.map((line, i) => (
        <Card key={i}>
          <CardContent className="flex flex-col gap-3">
            <div className="flex items-start gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground">
                  {line.speaker}
                </span>
                <p lang="en" className="text-lg leading-snug font-medium">
                  {line.text}
                </p>
              </div>
              <SpeakButton onClick={() => sayAs(line.text, line.speaker)} />
            </div>
            <ul className="flex flex-col gap-1 border-l-2 border-primary/30 pl-3">
              {line.alternatives.map((alt) => (
                <li key={alt} className="flex items-center gap-2">
                  <span lang="en" className="flex-1">
                    {alt}
                  </span>
                  <SpeakButton onClick={() => sayAs(alt, line.speaker)} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function SpeakButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={onClick}
      aria-label="Listen"
    >
      <Volume2 />
    </Button>
  )
}

// ---- 3. Language takeaway ----

function Takeaway({ scene }: { scene: SceneData }) {
  return (
    <div className="flex flex-col gap-6">
      {KINDS.map(({ kind, label, className }) => {
        const items = scene.takeaway.filter((t) => t.kind === kind)
        if (items.length === 0) return null
        return (
          <section key={kind} className="flex flex-col gap-3">
            <h2>
              <span className={cn("rounded-md px-2 py-0.5 text-sm", className)}>
                {label}
              </span>
            </h2>
            <ul className="flex flex-col gap-3">
              {items.map((t) => (
                <li key={t.text} className="flex flex-col gap-1">
                  <p lang="en" className="font-semibold">
                    {t.text}
                  </p>
                  <p className="text-sm">{t.explanation}</p>
                  {t.example && (
                    <p
                      lang="en"
                      className="text-sm text-muted-foreground italic"
                    >
                      “{t.example}”
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

// ---- 4. Shadowing : répéter le dialogue réplique par réplique ----

function Shadowing({
  scene,
  lines,
  voiceOf,
}: {
  scene: SceneData
  lines: Line[]
  voiceOf: (speaker: string) => Voice
}) {
  const markDone = useMutation(api.shadowing.markDone)
  const toggleHard = useMutation(api.shadowing.toggleHard)
  const total = lines.length
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [hideText, setHideText] = useState(false)
  const isHard = scene.hard.includes(index)

  function next() {
    markDone({ sceneId: scene._id, index })
    if (index + 1 < total) setIndex(index + 1)
    else setFinished(true)
  }

  if (finished) {
    return (
      <Finished
        scene={scene}
        lines={lines}
        onRestart={() => {
          setIndex(0)
          setFinished(false)
        }}
        onPractise={(i) => {
          setIndex(i)
          setFinished(false)
        }}
      />
    )
  }

  return (
    <>
      <div className="flex items-center gap-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${((index + 1) / total) * 100}%` }}
          />
        </div>
        <span className="text-sm text-muted-foreground tabular-nums">
          {index + 1} / {total}
        </span>
      </div>

      {/* key : chaque réplique repart sans enregistrement ni score */}
      <LineCard
        key={index}
        line={lines[index]}
        voice={voiceOf(lines[index].speaker)}
        hideText={hideText}
        onToggleHide={() => setHideText((h) => !h)}
      />

      <div className="flex items-center justify-between gap-2">
        <Button
          variant="ghost"
          onClick={() => setIndex(index - 1)}
          disabled={index === 0}
        >
          <ArrowLeft data-icon="inline-start" /> Previous
        </Button>
        <Button
          variant={isHard ? "secondary" : "ghost"}
          onClick={() => toggleHard({ sceneId: scene._id, index })}
          aria-pressed={isHard}
          className={cn(isHard && "text-amber-600 dark:text-amber-400")}
        >
          <Flag data-icon="inline-start" />
          {isHard ? "To review" : "Hard"}
        </Button>
        <Button onClick={next}>
          {index + 1 < total ? "Next" : "Finish"}
          <ArrowRight data-icon="inline-end" />
        </Button>
      </div>
    </>
  )
}

function LineCard({
  line,
  voice,
  hideText,
  onToggleHide,
}: {
  line: Line
  voice: Voice
  hideText: boolean
  onToggleHide: () => void
}) {
  const recorder = useRecorder()
  const [playing, setPlaying] = useState<"normal" | "slow" | null>(null)
  const { gender, index: voiceNumber, pitch } = voice

  // Lire la réplique dès qu'elle s'affiche
  useEffect(() => {
    say(line.text, 0.9, { gender, index: voiceNumber, pitch })
    return () => window.speechSynthesis?.cancel()
  }, [line.text, gender, voiceNumber, pitch])

  async function listen(rate: number, kind: "normal" | "slow") {
    setPlaying(kind)
    await say(line.text, rate, voice)
    setPlaying(null)
  }

  async function compare() {
    await say(line.text, 0.9, voice)
    recorder.play()
  }

  const result =
    recorder.transcript !== null
      ? compareWords(line.text, recorder.transcript)
      : null

  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-md bg-muted px-2 py-0.5 text-sm text-muted-foreground">
            {line.speaker}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleHide}
            aria-pressed={hideText}
          >
            {hideText ? (
              <Eye data-icon="inline-start" />
            ) : (
              <EyeOff data-icon="inline-start" />
            )}
            {hideText ? "Show text" : "Hide text"}
          </Button>
        </div>

        {result ? (
          <ScoredLine words={result.words} />
        ) : (
          <p
            lang="en"
            className={cn(
              "text-2xl leading-snug font-medium text-balance transition",
              hideText && "blur-md select-none"
            )}
          >
            {line.text}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => listen(0.9, "normal")}
            disabled={recorder.recording}
          >
            <Volume2 data-icon="inline-start" />
            {playing === "normal" ? "Playing…" : "Listen"}
          </Button>
          <Button
            variant="outline"
            onClick={() => listen(0.6, "slow")}
            disabled={recorder.recording}
          >
            <Snail data-icon="inline-start" />
            {playing === "slow" ? "Playing…" : "Slow"}
          </Button>
          {recorder.recording ? (
            <Button variant="destructive" onClick={recorder.stop}>
              <Square data-icon="inline-start" /> Stop
            </Button>
          ) : (
            <Button onClick={recorder.start}>
              <Mic data-icon="inline-start" />
              {recorder.audioUrl ? "Repeat again" : "Repeat"}
            </Button>
          )}
        </div>

        {recorder.error && (
          <p role="alert" className="text-sm text-destructive">
            {recorder.error}
          </p>
        )}

        {recorder.recording && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="size-2 animate-pulse rounded-full bg-destructive" />
            Recording… say the line, then press Stop.
          </p>
        )}

        {recorder.audioUrl && !recorder.recording && (
          <div className="flex flex-col gap-3 rounded-xl bg-muted/60 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={recorder.play}>
                <Play data-icon="inline-start" /> My voice
              </Button>
              <Button variant="outline" size="sm" onClick={compare}>
                <RotateCcw data-icon="inline-start" /> Model, then me
              </Button>
              {result && (
                <span
                  className={cn(
                    "ml-auto text-sm font-medium",
                    result.score >= 80
                      ? "text-emerald-600 dark:text-emerald-400"
                      : result.score >= 50
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-rose-600 dark:text-rose-400"
                  )}
                >
                  {result.score}% of the words
                </span>
              )}
            </div>
            {result ? (
              <p className="text-sm text-muted-foreground">
                Green words were understood, red ones were missed. Try again
                until everything is green!
              </p>
            ) : (
              recorder.transcript === null &&
              !recorder.canScore && (
                <p className="text-sm text-muted-foreground">
                  Automatic scoring only works in Google Chrome. Listen to your
                  voice and compare.
                </p>
              )
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ScoredLine({ words }: { words: WordResult[] }) {
  return (
    <p lang="en" className="text-2xl leading-snug font-medium text-balance">
      {words.map((w, i) => (
        <span key={i}>
          <span
            className={
              w.said
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 underline decoration-2 underline-offset-4 dark:text-rose-400"
            }
          >
            {w.word}
          </span>{" "}
        </span>
      ))}
    </p>
  )
}

function Finished({
  scene,
  lines,
  onRestart,
  onPractise,
}: {
  scene: SceneData
  lines: Line[]
  onRestart: () => void
  onPractise: (index: number) => void
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-8 text-primary" />
          <div>
            <p className="text-xl font-semibold">Scene complete!</p>
            <p className="text-muted-foreground">{scene.title}</p>
          </div>
        </div>

        {scene.hard.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 font-medium">
              <Flag className="size-4 text-amber-600 dark:text-amber-400" />
              Lines to review
            </p>
            <ul className="flex flex-col gap-1">
              {[...scene.hard]
                .sort((a, b) => a - b)
                .filter((i) => lines[i])
                .map((i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => onPractise(i)}
                      className="text-left underline-offset-4 hover:underline"
                    >
                      {lines[i].text}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={onRestart}>
            <RotateCcw data-icon="inline-start" /> Practise again
          </Button>
          {scene.next ? (
            <Link
              href={`/shadowing/${scene.category.slug}/${scene.next.slug}`}
              className={buttonVariants()}
            >
              Next scene: {scene.next.title}
              <ArrowRight data-icon="inline-end" />
            </Link>
          ) : (
            <Link
              href={`/shadowing/${scene.category.slug}`}
              className={buttonVariants()}
            >
              Back to {scene.category.title}
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
