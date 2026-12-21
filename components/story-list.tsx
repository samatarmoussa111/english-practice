"use client"

import Link from "next/link"
import { useQuery } from "convex/react"
import { ChevronRight, Lock, Star } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Badge } from "@/components/ui/badge"
import { itemKey } from "@/lib/grammar"

type ListItem = { kind: "story" | "final"; slug: string; title: string }

const FINAL_STATUS = {
  open: { label: "Your turn", variant: "default" },
  pending: { label: "Waiting for correction", variant: "secondary" },
  corrected: { label: "Corrected", variant: "outline" },
} as const

export function StoryList({
  base,
  tense,
  items,
}: {
  base: string
  tense: string
  items: ListItem[]
}) {
  const statuses = useQuery(api.grammar.conversationStatuses, {
    keys: items
      .filter((i) => i.kind === "final")
      .map((i) => itemKey(tense, i.slug)),
  })

  // Numéro de chaque story (les final conversations ne sont pas numérotées)
  const numbers = items.map(
    (_, i) => items.slice(0, i + 1).filter((x) => x.kind === "story").length
  )
  return (
    <ul className="flex flex-col gap-2">
      {items.map((item, i) => {
        if (item.kind === "story") {
          return (
            <li key={item.slug}>
              <Link
                href={`${base}/${item.slug}`}
                className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/50"
              >
                <span className="w-5 text-sm text-muted-foreground tabular-nums">
                  {numbers[i]}
                </span>
                <span className="flex-1 font-medium">{item.title}</span>
                <ChevronRight className="size-4 text-muted-foreground" />
              </Link>
            </li>
          )
        }
        const status = statuses?.[itemKey(tense, item.slug)]
        return (
          <li key={item.slug}>
            <Link
              href={`${base}/${item.slug}`}
              className="flex items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 transition-colors hover:bg-primary/10"
            >
              <Star className="size-4 text-primary" />
              <span className="flex-1 font-medium">{item.title}</span>
              {statuses === undefined ? null : status ? (
                <Badge variant={FINAL_STATUS[status].variant}>
                  {FINAL_STATUS[status].label}
                </Badge>
              ) : (
                <Lock className="size-4 text-muted-foreground" />
              )}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
