"use client"

import { useEffect, useRef, useState } from "react"
import { Plus, X } from "lucide-react"

import { Button } from "@/components/ui/button"

const MAX = 1000
const WORD = /[\p{L}\p{N}'’-]/u
const EDGE = /[\s,;:.!?"“”()]/

export type Pick = { block: number; start: number; passage: string }

// Passage sélectionné : dans un seul paragraphe, et en mots entiers
function readPick(root: HTMLElement | null): Pick | null {
  const selection = window.getSelection()
  if (!root || !selection || selection.isCollapsed || !selection.rangeCount) {
    return null
  }
  const range = selection.getRangeAt(0)
  const node = range.startContainer
  const from = node instanceof Element ? node : node.parentElement
  const block = from?.closest<HTMLElement>("[data-block]")
  if (!block || !root.contains(block)) return null

  const text = block.textContent ?? ""
  const offset = (container: Node, position: number) => {
    const before = document.createRange()
    before.setStart(block, 0)
    before.setEnd(container, position)
    return before.toString().length
  }
  let start = offset(node, range.startOffset)
  let end = block.contains(range.endContainer)
    ? offset(range.endContainer, range.endOffset)
    : text.length

  while (start < end && EDGE.test(text[start])) start++
  while (end > start && EDGE.test(text[end - 1])) end--
  if (start === end) return null
  while (start > 0 && WORD.test(text[start]) && WORD.test(text[start - 1])) {
    start--
  }
  while (
    end < text.length &&
    WORD.test(text[end - 1]) &&
    WORD.test(text[end])
  ) {
    end++
  }
  return {
    block: Number(block.dataset.block),
    start,
    passage: text.slice(start, end),
  }
}

export type Toast = { text: string; onUndo?: () => void }

// Sélectionner un passage affiche une barre pour demander son explication.
// En bas de l'écran, car le menu du téléphone occupe la place autour du texte.
export function BookSelection({
  onAdd,
  toast,
  children,
}: {
  onAdd: (pick: Pick) => Promise<void>
  toast: Toast | null
  children: React.ReactNode
}) {
  const root = useRef<HTMLDivElement>(null)
  const [pick, setPick] = useState<Pick | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function onChange() {
      clearTimeout(timer)
      const next = readPick(root.current)
      if (next) setPick(next)
      // Toucher la barre peut effacer la sélection juste avant le clic
      else timer = setTimeout(() => setPick(null), 400)
    }
    document.addEventListener("selectionchange", onChange)
    return () => {
      clearTimeout(timer)
      document.removeEventListener("selectionchange", onChange)
    }
  }, [])

  function close() {
    window.getSelection()?.removeAllRanges()
    setPick(null)
  }

  const tooLong = Boolean(pick && pick.passage.length > MAX)

  return (
    <>
      <div ref={root}>{children}</div>
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] select-none"
      >
        {pick ? (
          <div className="pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-xl border bg-popover p-3 text-popover-foreground shadow-lg">
            <div className="flex items-start gap-2">
              <p
                lang="en"
                className="line-clamp-2 min-w-0 flex-1 text-sm font-medium"
              >
                {tooLong ? "That's too long to explain." : pick.passage}
              </p>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Cancel"
                className="-mt-1 -mr-1 shrink-0"
                onClick={close}
              >
                <X />
              </Button>
            </div>
            <Button
              className="h-10 w-full"
              disabled={tooLong || saving}
              onPointerDown={(e) => e.preventDefault()}
              onClick={async () => {
                setSaving(true)
                await onAdd(pick)
                setSaving(false)
                close()
              }}
            >
              <Plus data-icon="inline-start" /> Explain this
            </Button>
          </div>
        ) : toast ? (
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border bg-popover px-4 py-3 text-sm font-medium text-popover-foreground shadow-lg">
            {toast.text}
            {toast.onUndo && (
              <Button variant="outline" size="sm" onClick={toast.onUndo}>
                Undo
              </Button>
            )}
          </div>
        ) : null}
      </div>
    </>
  )
}
