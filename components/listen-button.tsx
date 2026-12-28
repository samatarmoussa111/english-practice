"use client"

import { Turtle, Volume2 } from "lucide-react"

import { speak } from "@/lib/speech"
import { Button } from "@/components/ui/button"

// Lit un texte anglais à voix haute ; `slow` pour bien entendre chaque son
export function ListenButton({
  text,
  slow = false,
}: {
  text: string
  slow?: boolean
}) {
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      className="shrink-0"
      aria-label={`${slow ? "Listen slowly" : "Listen"}: ${text}`}
      onClick={() => void speak(text, slow ? 0.45 : 0.9)}
    >
      {slow ? <Turtle /> : <Volume2 />}
    </Button>
  )
}
