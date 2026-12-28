import { notFound } from "next/navigation"

import { BackLink } from "@/components/back-link"
import { NavCard } from "@/components/nav-card"
import { findStructure, findTime } from "@/lib/grammar"

export default async function StructurePage({
  params,
}: {
  params: Promise<{ time: string; structure: string }>
}) {
  const { time: timeSlug, structure: slug } = await params
  const time = findTime(timeSlug)
  const structure = findStructure(timeSlug, slug)
  if (!time || !structure) notFound()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href={`/grammar/${time.slug}`} label={time.title} />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            {structure.title}
          </h1>
          <ul className="flex flex-col gap-1 text-muted-foreground">
            {structure.patterns.map((p) => (
              <li key={p.name}>{p.name}</li>
            ))}
          </ul>
        </div>
      </header>

      <ul className="flex flex-col gap-3">
        {structure.topics.map((t) => (
          <li key={t.slug}>
            <NavCard
              href={`/grammar/${time.slug}/${structure.slug}/${t.slug}`}
              title={t.title}
            />
          </li>
        ))}
      </ul>
    </main>
  )
}
