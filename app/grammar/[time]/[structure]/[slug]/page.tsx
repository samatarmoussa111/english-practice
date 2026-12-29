import { notFound } from "next/navigation"

import { BackLink } from "@/components/back-link"
import { Catchable } from "@/components/catchable"
import { findStructure } from "@/lib/grammar"

export default async function TopicPage({
  params,
}: {
  params: Promise<{ time: string; structure: string; slug: string }>
}) {
  const { time, structure: structureSlug, slug } = await params
  const structure = findStructure(time, structureSlug)
  const topic = structure?.topics.find((t) => t.slug === slug)
  if (!structure || !topic) notFound()

  const base = `/grammar/${time}/${structure.slug}`

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 pt-12 pb-28">
      <header className="flex flex-col gap-4">
        <BackLink href={base} label={structure.title} />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            {topic.title}
          </h1>
          <p className="text-muted-foreground">
            Select anything you like to keep it in My catches.
          </p>
        </div>
      </header>

      <Catchable title={topic.title} href={`${base}/${topic.slug}`}>
        <section lang="en" className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">The story</h2>
          {topic.story.map((p, i) => (
            <p key={i} data-context className="text-lg leading-relaxed">
              {p}
            </p>
          ))}
        </section>

        <section lang="en" className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">The dialogue</h2>
          {topic.dialogue.context && (
            <p className="text-muted-foreground italic">
              {topic.dialogue.context}
            </p>
          )}
          <ul className="flex flex-col gap-4">
            {topic.dialogue.lines.map((l, i) => (
              <li key={i} className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-muted-foreground select-none">
                  {l.speaker}
                </span>
                <p data-context className="text-lg leading-relaxed">
                  {l.text}
                </p>
              </li>
            ))}
          </ul>
        </section>
      </Catchable>
    </main>
  )
}
