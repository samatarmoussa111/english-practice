"use client"

import Image from "next/image"
import Link from "next/link"
import { useQuery } from "convex/react"
import {
  ArrowLeft,
  ChevronRight,
  Image as ImageIcon,
  NotebookPen,
} from "lucide-react"

import { api } from "@/convex/_generated/api"
import { StatusBadge } from "@/components/status-badge"
import { buttonVariants } from "@/components/ui/button"
import { formatDate } from "@/lib/format"

export default function HistoryPage() {
  const descriptions = useQuery(api.descriptions.list)

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <Link
          href="/picture"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Describe a picture
        </Link>
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">History</h1>
            <p className="text-muted-foreground">
              All your picture descriptions, their corrections and your notes.
            </p>
          </div>
          <Link href="/picture" className={buttonVariants()}>
            <ImageIcon data-icon="inline-start" /> New
          </Link>
        </div>
      </header>

      {descriptions === undefined ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : descriptions.length === 0 ? (
        <p className="text-muted-foreground">
          No descriptions yet.{" "}
          <Link href="/picture" className="underline underline-offset-4">
            Describe your first picture
          </Link>
          .
        </p>
      ) : (
        <ul className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
          {descriptions.map((w) => (
            <li key={w._id}>
              <Link
                href={`/picture/${w._id}`}
                className="flex items-center gap-4 px-4 py-3 transition-colors hover:bg-muted/50"
              >
                <Image
                  src={w.image}
                  alt=""
                  width={56}
                  height={40}
                  className="h-10 w-14 shrink-0 rounded-md object-cover"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate font-medium">{w.title}</p>
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    {formatDate(w._creationTime)}
                    {w.hasNotes && (
                      <span className="flex items-center gap-1">
                        · <NotebookPen className="size-3.5" /> Notes
                      </span>
                    )}
                  </p>
                </div>
                <StatusBadge status={w.status} />
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
