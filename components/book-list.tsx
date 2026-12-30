"use client"

import { useQuery } from "convex/react"

import { api } from "@/convex/_generated/api"
import { useBookCode } from "@/components/book-gate"
import { NavCard } from "@/components/nav-card"

export function BookList() {
  const books = useQuery(api.books.list, { code: useBookCode() })

  if (!books) return <div className="h-20 animate-pulse rounded-xl bg-muted" />
  if (!books.length) {
    return <p className="text-muted-foreground">No books yet.</p>
  }
  return (
    <ul className="flex flex-col gap-3">
      {books.map((b) => (
        <li key={b.slug}>
          <NavCard
            href={
              b.firstPage === undefined
                ? undefined
                : `/books/${b.slug}/${b.firstPage}`
            }
            title={b.title}
            summary={b.author}
          />
        </li>
      ))}
    </ul>
  )
}
