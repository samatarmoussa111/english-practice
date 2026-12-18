"use client"

import Image from "next/image"
import Link from "next/link"
import { useQuery } from "convex/react"
import { ArrowLeft } from "lucide-react"

import { api } from "@/convex/_generated/api"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function VocabPage() {
  const themes = useQuery(api.vocab.listThemes)

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <Link
          href="/"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Home
        </Link>
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Vocabulary</h1>
          <p className="text-muted-foreground">Choose a list to practise.</p>
        </div>
      </header>

      {themes === undefined ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : themes.length === 0 ? (
        <p className="text-muted-foreground">No lists yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {themes.map((theme) => (
            <li key={theme.slug}>
              <Link
                href={`/vocab/${theme.slug}`}
                className="block rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Card className="h-full pt-0 transition-colors hover:bg-muted/50">
                  {theme.cover && (
                    <div className="relative aspect-[4/3] bg-muted">
                      <Image
                        src={theme.cover}
                        alt=""
                        fill
                        sizes="(min-width: 640px) 384px, 100vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="text-lg">{theme.title}</CardTitle>
                    <CardDescription>{theme.wordCount} words</CardDescription>
                  </CardHeader>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
