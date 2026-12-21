import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowRight } from "lucide-react"

import { BackLink } from "@/components/back-link"
import { FinalConversation } from "@/components/final-conversation"
import { Takeaways } from "@/components/takeaways"
import { buttonVariants } from "@/components/ui/button"
import { findGroup, findTense, itemKey, type Item } from "@/lib/grammar"
import { cn } from "@/lib/utils"

const slugOf = (i: Item) => (i.kind === "story" ? i.story.slug : i.slug)
const titleOf = (i: Item) => (i.kind === "story" ? i.story.title : i.title)

export default async function StoryPage({
  params,
}: {
  params: Promise<{ group: string; tense: string; slug: string }>
}) {
  const { group: groupSlug, tense: tenseSlug, slug } = await params
  const group = findGroup(groupSlug)
  const tense = findTense(groupSlug, tenseSlug)
  const items = tense?.items ?? []
  const index = items.findIndex((i) => slugOf(i) === slug)
  if (!group || !tense || index === -1) notFound()

  const item = items[index]
  const base = `/grammar/${group.slug}/${tense.slug}`
  const prev = items[index - 1]
  const next = items[index + 1]
  const storyCount = items.filter((i) => i.kind === "story").length
  const storyNumber = items
    .slice(0, index + 1)
    .filter((i) => i.kind === "story").length

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <BackLink href={base} label={tense.title} />

      {item.kind === "story" ? (
        <>
          <header className="flex flex-col gap-2">
            <p className="text-sm text-muted-foreground">
              Story {storyNumber} of {storyCount}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight">
              {item.story.title}
            </h1>
            <p className="text-muted-foreground italic">{item.story.context}</p>
          </header>

          <article lang="en" className="flex flex-col gap-4 text-lg leading-relaxed">
            {item.story.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </article>

          <Takeaways story={itemKey(tense.slug, item.story.slug)} />
        </>
      ) : (
        <FinalConversation
          title={item.title}
          conversationKey={itemKey(tense.slug, item.slug)}
          covers={item.covers.map((s) => {
            const story = items.find((i) => slugOf(i) === s)
            return {
              key: itemKey(tense.slug, s),
              title: story ? titleOf(story) : s,
              href: `${base}/${s}`,
            }
          })}
        />
      )}

      <nav className="mt-auto flex flex-wrap justify-between gap-3 border-t pt-6">
        {prev ? (
          <Link
            href={`${base}/${slugOf(prev)}`}
            className={cn(buttonVariants({ variant: "ghost" }), "max-w-[48%]")}
          >
            <ArrowLeft data-icon="inline-start" />
            <span className="truncate">{titleOf(prev)}</span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            href={`${base}/${slugOf(next)}`}
            className={cn(buttonVariants({ variant: "ghost" }), "max-w-[48%]")}
          >
            <span className="truncate">{titleOf(next)}</span>
            <ArrowRight data-icon="inline-end" />
          </Link>
        )}
      </nav>
    </main>
  )
}
