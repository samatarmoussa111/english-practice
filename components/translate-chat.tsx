"use client"

import { useEffect, useRef, useState } from "react"
import {
  Check,
  Copy,
  Languages,
  SendHorizontal,
  Volume2,
  X,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { speak } from "@/lib/speech"
import { cn } from "@/lib/utils"

// Traducteur intégré à Chrome (on-device). Pas encore dans les types du DOM.
type ChromeTranslator = { translate: (text: string) => Promise<string> }
type TranslatorStatic = {
  availability: (opts: {
    sourceLanguage: string
    targetLanguage: string
  }) => Promise<"unavailable" | "downloadable" | "downloading" | "available">
  create: (opts: {
    sourceLanguage: string
    targetLanguage: string
    monitor?: (m: EventTarget) => void
  }) => Promise<ChromeTranslator>
}

function getTranslatorApi(): TranslatorStatic | null {
  if (typeof self === "undefined" || !("Translator" in self)) return null
  return (self as unknown as { Translator: TranslatorStatic }).Translator
}

type Message = { id: number; french: string; english?: string; error?: string }

const LANGS = { sourceLanguage: "fr", targetLanguage: "en" }

export function TranslateChat() {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const [download, setDownload] = useState<number | null>(null)
  const [unsupported, setUnsupported] = useState(false)
  const translator = useRef<ChromeTranslator | null>(null)
  const nextId = useRef(1)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  // Garder le dernier message visible
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, download])

  async function getTranslator() {
    if (translator.current) return translator.current
    const api = getTranslatorApi()
    if (!api) throw new Error("unsupported")
    // Certains navigateurs exposent l'API sans jamais répondre : on n'attend pas plus de 10 s
    const availability = await Promise.race([
      api.availability(LANGS),
      new Promise<"unavailable">((resolve) =>
        setTimeout(() => resolve("unavailable"), 10_000)
      ),
    ])
    if (availability === "unavailable") throw new Error("unsupported")
    translator.current = await api.create({
      ...LANGS,
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          const loaded = (e as ProgressEvent).loaded
          setDownload(loaded >= 1 ? null : Math.round(loaded * 100))
        })
      },
    })
    setDownload(null)
    return translator.current
  }

  async function send() {
    const french = draft.trim()
    if (!french || busy) return
    const id = nextId.current++
    setMessages((m) => [...m, { id, french }])
    setDraft("")
    setBusy(true)
    try {
      const t = await getTranslator()
      const english = await t.translate(french)
      setMessages((m) => m.map((x) => (x.id === id ? { ...x, english } : x)))
    } catch (e) {
      const isUnsupported = e instanceof Error && e.message === "unsupported"
      if (isUnsupported) setUnsupported(true)
      setMessages((m) =>
        m.map((x) =>
          x.id === id
            ? {
                ...x,
                error: isUnsupported
                  ? "Translation only works in Google Chrome on a computer."
                  : "Translation failed. Please try again.",
              }
            : x
        )
      )
      setDownload(null)
    } finally {
      setBusy(false)
      inputRef.current?.focus()
    }
  }

  return (
    <>
      {open && (
        <div
          role="dialog"
          aria-label="Translate from French to English"
          className="fixed inset-x-3 bottom-20 z-50 flex max-h-[70svh] flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-2xl ring-1 ring-foreground/10 sm:inset-x-auto sm:right-6 sm:bottom-24 sm:w-96"
        >
          <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
            <div className="flex flex-col">
              <p className="font-medium">Translate</p>
              <p className="text-xs text-muted-foreground">French → English</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setOpen(false)}
              aria-label="Close the translator"
            >
              <X />
            </Button>
          </header>

          <div
            ref={listRef}
            className="flex min-h-40 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <p className="m-auto max-w-60 text-center text-sm text-muted-foreground">
                {unsupported
                  ? "Translation only works in Google Chrome on a computer."
                  : "Write something in French and get it in English."}
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className="flex flex-col gap-2">
                <p className="ml-8 self-end rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm whitespace-pre-wrap text-primary-foreground">
                  {m.french}
                </p>
                {m.english !== undefined ? (
                  <Answer text={m.english} />
                ) : m.error ? (
                  <p className="mr-8 self-start rounded-2xl rounded-bl-sm bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {m.error}
                  </p>
                ) : (
                  <p className="mr-8 self-start rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-sm text-muted-foreground">
                    {download !== null
                      ? `Downloading the translator… ${download}%`
                      : "Translating…"}
                  </p>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
            className="flex items-end gap-2 border-t p-3"
          >
            <Textarea
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  send()
                }
              }}
              placeholder="Write in French…"
              lang="fr"
              rows={1}
              className="max-h-32 min-h-10 resize-none text-sm"
              autoFocus
            />
            <Button
              type="submit"
              size="icon"
              disabled={!draft.trim() || busy}
              aria-label="Translate"
            >
              <SendHorizontal />
            </Button>
          </form>
        </div>
      )}

      <Button
        size="icon-lg"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close the translator" : "Open the translator"}
        aria-expanded={open}
        title="Translate French → English"
        className="fixed right-4 bottom-4 z-50 size-14 rounded-full shadow-lg sm:right-6 sm:bottom-6"
      >
        {open ? <X className="size-6" /> : <Languages className="size-6" />}
      </Button>
    </>
  )
}

function Answer({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div className="mr-8 flex flex-col gap-1 self-start">
      <p
        lang="en"
        className="rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-sm whitespace-pre-wrap select-text"
      >
        {text}
      </p>
      <div className="flex gap-1">
        <Button
          variant="ghost"
          size="xs"
          onClick={copy}
          className={cn(copied && "text-primary")}
        >
          {copied ? (
            <Check data-icon="inline-start" />
          ) : (
            <Copy data-icon="inline-start" />
          )}
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button variant="ghost" size="xs" onClick={() => speak(text)}>
          <Volume2 data-icon="inline-start" />
          Listen
        </Button>
      </div>
    </div>
  )
}
