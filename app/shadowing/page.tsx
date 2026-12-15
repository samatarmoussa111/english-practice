"use client"

import Link from "next/link"
import { useQuery } from "convex/react"
import { ArrowLeft, CheckCircle2, ChevronRight } from "lucide-react"

import { api } from "@/convex/_generated/api"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function ShadowingPage() {
  const categories = useQuery(api.shadowing.listCategories)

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
          <h1 className="text-3xl font-semibold tracking-tight">Shadowing</h1>
          <p className="text-muted-foreground">
            Real-life scenes in natural American English: read the dialogue,
            learn the useful language, then repeat it line by line.
          </p>
        </div>
      </header>

      {categories === undefined ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <p className="text-muted-foreground">No situations yet.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/shadowing/${c.slug}`}
                className="block h-full rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <Card className="h-full transition-colors hover:bg-muted/50">
                  <CardHeader className="flex flex-col gap-3">
                    <CardTitle className="flex w-full items-center justify-between text-lg">
                      {c.title}
                      <ChevronRight className="size-4 text-muted-foreground" />
                    </CardTitle>
                    <CardDescription>{c.description}</CardDescription>
                    <Progress done={c.completed} total={c.sceneCount} />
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

function Progress({ done, total }: { done: number; total: number }) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${total ? (done / total) * 100 : 0}%` }}
        />
      </div>
      <p className="flex items-center gap-1 text-sm text-muted-foreground">
        {done === total && total > 0 && (
          <CheckCircle2 className="size-3.5 text-primary" />
        )}
        {done} / {total} scenes done
      </p>
    </div>
  )
}
