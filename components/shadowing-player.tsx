"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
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
import type { Doc } from "@/convex/_generated/dataModel"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { compareWords, type WordResult } from "@/lib/compare"
import { speak } from "@/lib/speech"
import { cn } from "@/lib/utils"

type Sentence = Doc<"shadowLessons">["sentences"][number]

const NOTE_KINDS = {
  object: {
    label: "Object",
    className: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  },
  phrasal: {
    label: "Phrasal verb",
    className:
      "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
  },
  chunk: {
    label: "Chunk",
    className:
      "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  },
} as const

export function ShadowingPlayer({
  category,
  lesson: lessonSlug,
}: {
  category: string
  lesson: string
}) {
  const lesson = useQuery(api.shadowing.getLesson, {
    category,
    lesson: lessonSlug,
  })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-6 px-4 py-12">
      <Link
        href={`/shadowing/${category}`}
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {lesson?.category.title ?? "Back"}
      </Link>

      {lesson === undefined ? (
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      ) : lesson === null ? (
        <p className="text-muted-foreground">This lesson doesn&apos;t exist.</p>
      ) : (
        // key : repartir de zéro quand on change de leçon
        <Lesson key={lesson._id} lesson={lesson} />
      )}
    </main>
  )
}

type LessonData = NonNullable<
  ReturnType<typeof useQuery<typeof api.shadowing.getLesson>>
>

function Lesson({ lesson }: { lesson: LessonData }) {
  const markDone = useMutation(api.shadowing.markDone)
  const toggleHard = useMutation(api.shadowing.toggleHard)
  const total = lesson.sentences.length
  const [index, setIndex] = useState(0)
  const [finished, setFinished] = useState(false)
  const [hideText, setHideText] = useState(false)

  const sentence = lesson.sentences[index]
  const isHard = lesson.hard.includes(index)

  function next() {
    markDone({ lessonId: lesson._id, index })
    if (index + 1 < total) setIndex(index + 1)
    else setFinished(true)
  }

  if (finished) {
    return (
      <Finished
        lesson={lesson}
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
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            {lesson.title}
          </h1>
          <p className="text-muted-foreground">{lesson.description}</p>
        </div>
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
      </header>

      {/* key : chaque phrase repart sans enregistrement ni score */}
      <SentenceCard
        key={index}
        sentence={sentence}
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
          onClick={() => toggleHard({ lessonId: lesson._id, index })}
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

function SentenceCard({
  sentence,
  hideText,
  onToggleHide,
}: {
  sentence: Sentence
  hideText: boolean
  onToggleHide: () => void
}) {
  const recorder = useRecorder()
  const [playing, setPlaying] = useState<"normal" | "slow" | null>(null)

  // Lire la phrase dès qu'elle s'affiche
  useEffect(() => {
    speak(sentence.text)
    return () => window.speechSynthesis?.cancel()
  }, [sentence.text])

  async function listen(rate: number, kind: "normal" | "slow") {
    setPlaying(kind)
    await speak(sentence.text, rate)
    setPlaying(null)
  }

  async function compare() {
    await speak(sentence.text)
    recorder.play()
  }

  const result =
    recorder.transcript !== null
      ? compareWords(sentence.text, recorder.transcript)
      : null

  return (
    <>
      <Card>
        <CardContent className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-muted px-2 py-0.5 text-sm text-muted-foreground">
              {sentence.speaker}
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
            <ScoredSentence words={result.words} />
          ) : (
            <p
              lang="en"
              className={cn(
                "text-2xl leading-snug font-medium text-balance transition",
                hideText && "blur-md select-none"
              )}
            >
              {sentence.text}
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
              Recording… say the sentence, then press Stop.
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
                    Automatic scoring only works in Google Chrome. Listen to
                    your voice and compare.
                  </p>
                )
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {sentence.notes.length > 0 && (
        <ul className="flex flex-col gap-2">
          {sentence.notes.map((note) => (
            <li
              key={`${note.kind}-${note.text}`}
              className="flex flex-wrap items-baseline gap-x-2 gap-y-1"
            >
              <span
                className={cn(
                  "rounded-md px-2 py-0.5 text-xs",
                  NOTE_KINDS[note.kind].className
                )}
              >
                {NOTE_KINDS[note.kind].label}
              </span>
              <span className="font-medium">{note.text}</span>
              <span className="text-sm text-muted-foreground">
                {note.explanation}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function ScoredSentence({ words }: { words: WordResult[] }) {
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
  lesson,
  onRestart,
  onPractise,
}: {
  lesson: LessonData
  onRestart: () => void
  onPractise: (index: number) => void
}) {
  return (
    <Card>
      <CardContent className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-8 text-primary" />
          <div>
            <p className="text-xl font-semibold">Lesson complete!</p>
            <p className="text-muted-foreground">{lesson.title}</p>
          </div>
        </div>

        {lesson.hard.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="flex items-center gap-2 font-medium">
              <Flag className="size-4 text-amber-600 dark:text-amber-400" />
              Sentences to review
            </p>
            <ul className="flex flex-col gap-1">
              {[...lesson.hard]
                .sort((a, b) => a - b)
                .map((i) => (
                  <li key={i}>
                    <button
                      type="button"
                      onClick={() => onPractise(i)}
                      className="text-left underline-offset-4 hover:underline"
                    >
                      {lesson.sentences[i].text}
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
          {lesson.next ? (
            <Link
              href={`/shadowing/${lesson.category.slug}/${lesson.next.slug}`}
              className={buttonVariants()}
            >
              Next lesson: {lesson.next.title}
              <ArrowRight data-icon="inline-end" />
            </Link>
          ) : (
            <Link
              href={`/shadowing/${lesson.category.slug}`}
              className={buttonVariants()}
            >
              Back to {lesson.category.title}
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// ---- Enregistrement de la voix + reconnaissance vocale (Chrome) ----

type Recognition = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>
  }) => void
  onerror: () => void
  start: () => void
  stop: () => void
}

function getRecognition(): Recognition | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition
    webkitSpeechRecognition?: new () => Recognition
  }
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return Ctor ? new Ctor() : null
}

function useRecorder() {
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [transcript, setTranscript] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [canScore, setCanScore] = useState(true)
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const recognition = useRef<Recognition | null>(null)
  const heard = useRef("")
  const audio = useRef<HTMLAudioElement | null>(null)

  // Libérer l'ancien enregistrement
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  async function start() {
    setError(null)
    window.speechSynthesis?.cancel()
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError(
        "The microphone is blocked. Allow it in your browser settings and try again."
      )
      return
    }
    const chunks: Blob[] = []
    const rec = new MediaRecorder(stream)
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })))
    }
    rec.start()
    mediaRecorder.current = rec

    // Score automatique si le navigateur sait transcrire
    heard.current = ""
    setTranscript(null)
    const r = getRecognition()
    setCanScore(!!r)
    if (r) {
      r.lang = "en-US"
      r.interimResults = false
      r.continuous = true
      r.onresult = (e) => {
        heard.current = Array.from(e.results)
          .map((res) => res[0].transcript)
          .join(" ")
      }
      r.onerror = () => {}
      try {
        r.start()
        recognition.current = r
      } catch {
        recognition.current = null
      }
    }
    setRecording(true)
  }

  function stop() {
    mediaRecorder.current?.stop()
    setRecording(false)
    const r = recognition.current
    if (r) {
      // Laisser le temps au dernier résultat d'arriver
      r.stop()
      setTimeout(() => setTranscript(heard.current), 600)
      recognition.current = null
    }
  }

  function play() {
    if (!audioUrl) return
    audio.current?.pause()
    audio.current = new Audio(audioUrl)
    audio.current.play()
  }

  return { recording, audioUrl, transcript, error, canScore, start, stop, play }
}
