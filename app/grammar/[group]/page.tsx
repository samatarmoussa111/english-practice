import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronRight } from "lucide-react"

import { BackLink } from "@/components/back-link"
import { Badge } from "@/components/ui/badge"
import { findGroup } from "@/lib/grammar"

export default async function GrammarGroupPage({
  params,
}: {
  params: Promise<{ group: string }>
}) {
  const { group: slug } = await params
  const group = findGroup(slug)
  if (!group) notFound()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href="/grammar" label="Grammar use" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            {group.title}
          </h1>
          <p className="text-muted-foreground">{group.summary}</p>
        </div>
      </header>

      <ul className="flex flex-col gap-3">
        {group.tenses.map((t) => {
          const ready = Boolean(t.items?.length)
          const content = (
            <>
              <div className="flex flex-1 flex-col gap-0.5">
                <span className="text-lg font-medium">{t.title}</span>
                <span className="text-sm text-muted-foreground">
                  {t.summary}
                </span>
              </div>
              {ready ? (
                <ChevronRight className="size-4 text-muted-foreground" />
              ) : (
                <Badge variant="secondary">Coming soon</Badge>
              )}
            </>
          )
          return (
            <li key={t.slug}>
              {ready ? (
                <Link
                  href={`/grammar/${group.slug}/${t.slug}`}
                  className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/50"
                >
                  {content}
                </Link>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border p-4 opacity-60">
                  {content}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </main>
  )
}
