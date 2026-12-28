"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation } from "convex/react"
import { Check, Plus, X } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const MAX = 500

type Picked = { text: string; context: string }

// Texte sélectionné dans `root`, sans la ponctuation qui traîne aux extrémités
function readSelection(root: HTMLElement | null): Picked | null {
  const selection = window.getSelection()
  if (!root || !selection || selection.isCollapsed || !selection.rangeCount) {
    return null
  }
  const range = selection.getRangeAt(0)
  if (!root.contains(range.commonAncestorContainer)) return null
  const text = selection
    .toString()
    .replace(/\s+/g, " ")
    .replace(/^[\s,;:."“”]+|[\s,;:."“”]+$/g, "")
  if (!text) return null
  const start =
    range.startContainer instanceof Element
      ? range.startContainer
      : range.startContainer.parentElement
  const context = start?.closest("[data-context]")?.textContent ?? ""
  return { text, context: context.slice(0, 2000) }
}

// Sélectionner un passage affiche une barre pour l'envoyer dans My catches.
// La barre est en bas de l'écran : sur mobile, le menu de sélection du
// téléphone occupe déjà la place autour du texte.
export function Catchable({
  title,
  href,
  children,
}: {
  title: string
  href: string
  children: React.ReactNode
}) {
  const add = useMutation(api.catches.add)
  const root = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLFormElement>(null)
  const [note, setNote] = useState("")
  const [picked, setPicked] = useState<Picked | null>(null)
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  )

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function onChange() {
      clearTimeout(timer)
      const next = readSelection(root.current)
      if (next) {
        setPicked(next)
        setState((s) => (s === "saving" ? s : "idle"))
      } else {
        // Toucher la barre peut effacer la sélection avant le clic, et écrire
        // dans le champ Why l'efface toujours : dans ce cas, on garde le passage
        timer = setTimeout(() => {
          if (bar.current?.contains(document.activeElement)) return
          setPicked(null)
          setNote("")
        }, 400)
      }
    }
    document.addEventListener("selectionchange", onChange)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("selectionchange", onChange)
    }
  }, [])

  useEffect(() => {
    if (state !== "saved" && state !== "error") return
    const timer = setTimeout(() => setState("idle"), 3000)
    return () => clearTimeout(timer)
  }, [state])

  const tooLong = Boolean(picked && picked.text.length > MAX)

  function close() {
    window.getSelection()?.removeAllRanges()
    setPicked(null)
    setNote("")
  }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!picked || tooLong || state === "saving") return
    setState("saving")
    try {
      await add({
        text: picked.text,
        note,
        source: { title, href, context: picked.context },
      })
      close()
      setState("saved")
    } catch {
      setState("error")
    }
  }

  const message =
    state === "saved"
      ? "Added to My catches"
      : state === "error"
        ? "Couldn't save it. Try again."
        : null

  return (
    <>
      <div ref={root} className="flex flex-col gap-10">
        {children}
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
      >
        {message ? (
          <p className="flex items-center gap-2 rounded-xl border bg-popover px-4 py-3 text-sm font-medium text-popover-foreground shadow-lg">
            {state === "saved" && <Check className="size-4" />}
            {message}
          </p>
        ) : picked ? (
          <form
            ref={bar}
            onSubmit={save}
            onKeyDown={(e) => e.key === "Escape" && close()}
            className="pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg"
          >
            <div className="flex items-start gap-2">
              <p
                lang="en"
                className="line-clamp-2 min-w-0 flex-1 text-sm font-medium"
              >
                {tooLong ? "That's too long to keep." : picked.text}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Cancel"
                className="-mt-1 -mr-1 shrink-0"
                onClick={close}
              >
                <X />
              </Button>
            </div>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Why? (optional, French is fine)"
              aria-label="Why (optional)"
              maxLength={1000}
              autoComplete="off"
              className="h-10 select-text"
            />
            <Button
              type="submit"
              className="h-10 w-full"
              disabled={tooLong || state === "saving"}
              onPointerDown={(e) => e.preventDefault()}
            >
              <Plus data-icon="inline-start" /> Add to My catches
            </Button>
          </form>
        ) : null}
      </div>
    </>
  )
}
