import Link from "next/link"
import { BookOpen, ChevronRight, PenLine } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-3xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">
          English Practice
        </h1>
        <p className="text-muted-foreground">
          Learn and remember everyday English words.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/vocab"
          className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <BookOpen className="mb-2 size-6 text-primary" />
              <CardTitle className="flex items-center justify-between text-lg">
                Vocabulary
                <ChevronRight className="size-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                Guess everyday objects from a photo, then reveal the word, its
                meaning and examples.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Card className="h-full opacity-60">
          <CardHeader>
            <PenLine className="mb-2 size-6 text-muted-foreground" />
            <CardTitle className="flex items-center justify-between text-lg">
              Writing
              <Badge variant="secondary">Coming soon</Badge>
            </CardTitle>
            <CardDescription>Practise writing in English.</CardDescription>
          </CardHeader>
        </Card>
      </div>
    </main>
  )
}
