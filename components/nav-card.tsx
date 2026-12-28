import Link from "next/link"
import { ChevronRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"

// Ligne cliquable, ou « Coming soon » s'il n'y a pas encore de contenu (href absent)
export function NavCard({
  href,
  title,
  summary,
}: {
  href?: string
  title: string
  summary?: string
}) {
  const content = (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-lg font-medium">{title}</span>
        {summary && (
          <span className="text-sm text-muted-foreground">{summary}</span>
        )}
      </div>
      {href ? (
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
      ) : (
        <Badge variant="secondary">Coming soon</Badge>
      )}
    </>
  )
  return href ? (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-xl border p-4 transition-colors hover:bg-muted/50"
    >
      {content}
    </Link>
  ) : (
    <div className="flex items-center gap-3 rounded-xl border p-4 opacity-60">
      {content}
    </div>
  )
}
