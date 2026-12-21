import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { BackLink } from "@/components/back-link"
import { groups } from "@/lib/grammar"

export default function GrammarPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href="/" label="Home" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Grammar use</h1>
          <p className="text-muted-foreground">
            When to use each tense, with short everyday stories to remember it.
          </p>
        </div>
      </header>

      <ul className="flex flex-col gap-3">
        {groups.map((g) => (
          <li key={g.slug}>
            <Link
              href={`/grammar/${g.slug}`}
              className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/50"
            >
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-lg font-medium">{g.title}</span>
                <span className="text-sm text-muted-foreground">
                  {g.summary}
                </span>
              </div>
              <ChevronRight className="size-4 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
