"use client"

import type { BookNote } from "@/components/book-reader"
import { ListenButton } from "@/components/listen-button"
import { Marked, Prose } from "@/components/prose"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"

// Texte à lire à voix haute, sans les marques de mise en forme
const spoken = (text: string) => text.replace(/\[\[|\]\]|\*/g, "")

// Un titre comme « so + adjective + that » ne se lit pas : on lit le passage
const spokenTitle = (note: BookNote) =>
  note.title.includes("+") ? note.passage : spoken(note.title)

export function BookNoteDialog({
  note,
  open,
  onOpenChange,
}: {
  note: BookNote | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85svh] overflow-y-auto sm:max-w-lg">
        {note && (
          <div lang="en" className="flex min-w-0 flex-col gap-5">
            <div className="flex flex-col items-start gap-2 pr-8">
              <DialogTitle className="text-xl leading-snug font-semibold break-words">
                <Marked text={note.title} />
              </DialogTitle>
              <Badge variant="secondary">{note.kind}</Badge>
              <DialogDescription className="italic">
                “{note.passage}”
              </DialogDescription>
              <div className="flex gap-2">
                <ListenButton text={spokenTitle(note)} />
                <ListenButton text={spokenTitle(note)} slow />
              </div>
            </div>

            <Section title="Meaning">
              <Prose text={note.meaning} className="text-base" />
            </Section>
            {note.here && (
              <Section title="Here">
                <Prose text={note.here} className="text-base" />
              </Section>
            )}
            {note.build && (
              <Section title="How to build it">
                <Prose
                  text={note.build.pattern}
                  className="text-base font-medium"
                />
                <Examples items={note.build.examples} />
              </Section>
            )}
            {note.watchOut && (
              <Section title="Watch out">
                <Prose text={note.watchOut} className="text-base" />
              </Section>
            )}
            {note.examples.length > 0 && (
              <Section title="Examples">
                <Examples items={note.examples} listen />
              </Section>
            )}
            {note.goodToKnow && (
              <Section title="Good to know">
                <Prose text={note.goodToKnow} className="text-base" />
              </Section>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-1.5">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  )
}

function Examples({ items, listen }: { items: string[]; listen?: boolean }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map((text) => (
        <li key={text} className="flex items-center gap-3 border-l-2 pl-3">
          <Prose text={text} className="flex-1 text-base" />
          {listen && <ListenButton text={spoken(text)} />}
        </li>
      ))}
    </ul>
  )
}
