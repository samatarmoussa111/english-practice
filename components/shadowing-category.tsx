"use client"

import Link from "next/link"
import { useQuery } from "convex/react"
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Flag,
  Volume2,
} from "lucide-react"

import { api } from "@/convex/_generated/api"
import { speak } from "@/lib/speech"

export function ShadowingCategory({ slug }: { slug: string }) {
  const category = useQuery(api.shadowing.getCategory, { slug })

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <Link
        href="/shadowing"
        className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Shadowing
      </Link>

      {category === undefined ? (
        <div className="h-64 animate-pulse rounded-xl bg-muted" />
      ) : category === null ? (
        <p className="text-muted-foreground">
          This situation doesn&apos;t exist.
        </p>
      ) : (
        <>
          <header className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              {category.title}
            </h1>
            <p className="text-muted-foreground">{category.description}</p>
          </header>

          {category.characters.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Meet the characters</h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {category.characters.map((c) => (
                  <li key={c.name}>
                    <button
                      type="button"
                      onClick={() =>
                        speak(`Hi, I'm ${c.name}.`, 0.9, {
                          gender: c.gender,
                          index: c.voice,
                          pitch: c.pitch,
                        })
                      }
                      className="flex h-full w-full flex-col gap-1 rounded-xl p-3 text-left ring-1 ring-foreground/10 transition-colors hover:bg-muted/50"
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-medium">{c.name}</span>
                        <Volume2 className="size-4 text-muted-foreground" />
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {c.role}
                      </span>
                      <span className="text-sm">{c.description}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <h2 className="-mb-4 text-lg font-semibold">Scenes</h2>
          <ol className="flex flex-col divide-y rounded-xl ring-1 ring-foreground/10">
            {category.scenes.map((l, i) => (
              <li key={l.slug}>
                <Link
                  href={`/shadowing/${category.slug}/${l.slug}`}
                  className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-muted/50"
                >
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
                    {l.completed ? (
                      <CheckCircle2 className="size-5 text-primary" />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="font-medium">{l.title}</p>
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {l.scene}
                    </p>
                    <p className="flex items-center gap-2 text-xs text-muted-foreground">
                      {l.doneCount} / {l.lineCount} lines practised
                      {l.hardCount > 0 && (
                        <span className="flex items-center gap-1">
                          · <Flag className="size-3" /> {l.hardCount} to review
                        </span>
                      )}
                    </p>
                  </div>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </main>
  )
}
