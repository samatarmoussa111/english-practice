import { notFound } from "next/navigation"

import { BackLink } from "@/components/back-link"
import { StoryList } from "@/components/story-list"
import { findGroup, findTense } from "@/lib/grammar"

export default async function TensePage({
  params,
}: {
  params: Promise<{ group: string; tense: string }>
}) {
  const { group: groupSlug, tense: tenseSlug } = await params
  const group = findGroup(groupSlug)
  const tense = findTense(groupSlug, tenseSlug)
  if (!group || !tense?.items?.length) notFound()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href={`/grammar/${group.slug}`} label={group.title} />
        <h1 className="text-3xl font-semibold tracking-tight">{tense.title}</h1>
      </header>

      {tense.uses && (
        <section className="flex flex-col gap-3">
          <h2 className="text-lg font-semibold">When to use it</h2>
          <ul className="flex flex-col divide-y rounded-xl border">
            {tense.uses.map((u) => (
              <li key={u.title} className="flex flex-col gap-1 p-4">
                <p className="font-medium">{u.title}</p>
                {u.examples.map((ex) => (
                  <p key={ex} className="text-sm text-muted-foreground italic">
                    {ex}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Stories</h2>
        <StoryList
          base={`/grammar/${group.slug}/${tense.slug}`}
          tense={tense.slug}
          items={tense.items.map((i) =>
            i.kind === "story"
              ? { kind: "story", slug: i.story.slug, title: i.story.title }
              : { kind: "final", slug: i.slug, title: i.title }
          )}
        />
      </section>
    </main>
  )
}
