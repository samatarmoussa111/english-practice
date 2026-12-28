"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMutation, useQuery } from "convex/react"
import type { FunctionReturnType } from "convex/server"
import { Clock, Trash2 } from "lucide-react"

import { api } from "@/convex/_generated/api"
import type { Id } from "@/convex/_generated/dataModel"
import { BackLink } from "@/components/back-link"
import { ListenButton } from "@/components/listen-button"
import { Prose } from "@/components/prose"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

type Doc = NonNullable<FunctionReturnType<typeof api.catches.get>>
type CatchCard = NonNullable<Doc["card"]>

// Ce qu'on lit pour le titre : sans la partie à compléter
// (« might as well + verb » → « might as well »)
function spoken(doc: Doc) {
  const title = doc.card?.title ?? doc.text
  return title.replace(/\s*\+.*$/, "") || doc.text
}

export function CatchDetail({ id }: { id: string }) {
  const doc = useQuery(api.catches.get, { id })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <BackLink href="/catches" label="My catches" />

      {doc === undefined ? (
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      ) : doc === null ? (
        <p className="text-muted-foreground">This catch doesn&apos;t exist.</p>
      ) : (
        <>
          <header className="flex flex-col gap-3">
            <h1
              lang="en"
              className="text-3xl font-semibold tracking-tight text-balance break-words"
            >
              {doc.card?.title ?? doc.text}
            </h1>
            <div className="flex gap-2">
              <ListenButton text={spoken(doc)} />
              <ListenButton text={spoken(doc)} slow />
            </div>
            <div className="flex flex-col gap-1 border-l-2 pl-3 text-sm text-muted-foreground">
              {doc.card && (
                <p>
                  {doc.source ? "You picked" : "You heard"}:{" "}
                  <span lang="en">{doc.text}</span>
                </p>
              )}
              {doc.source && (
                <p>
                  From:{" "}
                  <Link
                    href={doc.source.href}
                    className="underline underline-offset-4 hover:text-foreground"
                  >
                    {doc.source.title}
                  </Link>
                </p>
              )}
              {doc.note && (
                <p className="whitespace-pre-line">Your note: {doc.note}</p>
              )}
            </div>
          </header>

          {doc.card ? (
            <CardSections card={doc.card} />
          ) : (
            <p className="flex items-center gap-2 text-muted-foreground">
              <Clock className="size-4 shrink-0" /> The details will be ready
              tomorrow.
            </p>
          )}

          <DeleteButton id={doc._id} />
        </>
      )}
    </main>
  )
}

function CardSections({ card }: { card: CatchCard }) {
  return (
    <>
      <Section title="What it means">
        <Prose text={card.meaning} className="text-base" />
      </Section>

      {card.build && (
        <Section title="How to build it">
          <Prose text={card.build} className="text-base" />
        </Section>
      )}

      <Section title="When you'll probably use it">
        <ul className="flex flex-col divide-y rounded-xl border">
          {card.situations.map((s, i) => (
            <li key={i} className="flex flex-col gap-1 p-4">
              <p className="font-medium">{s.title}</p>
              <Prose text={s.context} className="text-muted-foreground" />
              <div className="mt-1 flex items-start gap-3">
                <p lang="en" className="flex-1 text-lg">
                  “{s.example}”
                </p>
                <ListenButton text={s.example} />
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {card.goodToKnow && (
        <Section title="Good to know">
          <Prose text={card.goodToKnow} className="text-base" />
        </Section>
      )}

      <Section title="In French">
        <p>
          <span lang="fr" className="text-lg font-medium">
            {card.french.equivalent}
          </span>
          {card.french.direct && (
            <span className="text-sm text-muted-foreground">
              {" "}
              (almost word for word)
            </span>
          )}
        </p>
        <ul className="flex flex-col gap-3">
          {card.french.examples.map((ex, i) => (
            <li key={i} className="flex flex-col">
              <span lang="en" className="text-sm text-muted-foreground">
                {ex.english}
              </span>
              <span lang="fr">{ex.french}</span>
            </li>
          ))}
        </ul>
      </Section>
    </>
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
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function DeleteButton({ id }: { id: Id<"catches"> }) {
  const remove = useMutation(api.catches.remove)
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)

  async function confirm() {
    setError(false)
    try {
      await remove({ id })
      router.push("/catches")
    } catch {
      setOpen(false)
      setError(true)
    }
  }

  return (
    <div className="mt-auto flex flex-col gap-2 border-t pt-6">
      <Button
        variant="ghost"
        className="w-fit text-muted-foreground"
        onClick={() => setOpen(true)}
      >
        <Trash2 data-icon="inline-start" /> Delete
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          Couldn&apos;t delete it. Try again.
        </p>
      )}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this catch?</AlertDialogTitle>
            <AlertDialogDescription>
              You can&apos;t undo this.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirm}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
