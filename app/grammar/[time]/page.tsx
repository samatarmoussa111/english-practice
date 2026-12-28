import { notFound } from "next/navigation"

import { BackLink } from "@/components/back-link"
import { NavCard } from "@/components/nav-card"
import { PatternTable } from "@/components/pattern-table"
import { findTime } from "@/lib/grammar"

export default async function TimePage({
  params,
}: {
  params: Promise<{ time: string }>
}) {
  const { time: slug } = await params
  const time = findTime(slug)
  if (!time) notFound()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-4xl flex-col gap-10 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href="/grammar" label="Grammar use" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            {time.title}
          </h1>
          <p className="text-muted-foreground">{time.summary}</p>
        </div>
      </header>

      <PatternTable structures={time.structures} />

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Stories and dialogues</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {time.structures.map((s) => (
            <li key={s.slug}>
              <NavCard
                href={
                  s.topics.length ? `/grammar/${time.slug}/${s.slug}` : undefined
                }
                title={s.title}
                summary={s.summary}
              />
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
