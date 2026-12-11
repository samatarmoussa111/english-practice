"use client"

import Link from "next/link"
import { useMutation, useQuery } from "convex/react"
import { ArrowLeft } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { CorrectionView } from "@/components/correction-view"
import { TranslateChat } from "@/components/translate-chat"

export function DescriptionResult({ id }: { id: string }) {
  const description = useQuery(api.descriptions.get, { id })
  const toggleSaved = useMutation(api.descriptions.toggleSavedChange)
  const addPersonalNote = useMutation(api.descriptions.addPersonalNote)
  const removePersonalNote = useMutation(api.descriptions.removePersonalNote)

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-8 px-4 pt-12 pb-28">
      <div className="flex items-center justify-between">
        <Link
          href="/picture/history"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> History
        </Link>
        <Link
          href="/picture"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          New picture
        </Link>
      </div>

      {description === undefined ? (
        <div className="h-96 animate-pulse rounded-xl bg-muted" />
      ) : description === null ? (
        <p className="text-muted-foreground">
          This description doesn&apos;t exist.
        </p>
      ) : (
        <CorrectionView
          noun="description"
          doc={{ ...description, title: description.picture.title }}
          actions={{
            toggleSaved: (index) => toggleSaved({ id: description._id, index }),
            addPersonalNote: (text) =>
              addPersonalNote({ id: description._id, text }),
            removePersonalNote: (addedAt) =>
              removePersonalNote({ id: description._id, addedAt }),
          }}
        />
      )}
      <TranslateChat />
    </main>
  )
}
