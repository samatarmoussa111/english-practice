"use client"

import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeft } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { CorrectionView } from "@/components/correction-view"
import { TranslateChat } from "@/components/translate-chat"

export function WritingResult({ id }: { id: string }) {
  const writing = useQuery(api.writings.get, { id })
  const toggleSaved = useMutation(api.writings.toggleSavedChange)
  const addPersonalNote = useMutation(api.writings.addPersonalNote)
  const removePersonalNote = useMutation(api.writings.removePersonalNote)

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-8 px-4 pt-12 pb-28">
      <div className="flex items-center justify-between">
        <Link
          href="/writing/history"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> History
        </Link>
        <Link
          href="/writing"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          New writing
        </Link>
      </div>

      {writing === undefined ? (
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      ) : writing === null ? (
        <p className="text-muted-foreground">
          This writing doesn&apos;t exist.
        </p>
      ) : (
        <CorrectionView
          noun="writing"
          doc={{ ...writing, title: writing.subject, picture: undefined }}
          actions={{
            toggleSaved: (index) => toggleSaved({ id: writing._id, index }),
            addPersonalNote: (text) =>
              addPersonalNote({ id: writing._id, text }),
            removePersonalNote: (addedAt) =>
              removePersonalNote({ id: writing._id, addedAt }),
          }}
        />
      )}
      <TranslateChat />
    </main>
  )
}
