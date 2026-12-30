import Link from "next/link"
import {
  BookMarked,
  BookOpen,
  ChevronRight,
  Ear,
  GraduationCap,
  Image as ImageIcon,
  Languages,
  PenLine,
} from "lucide-react"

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
          Learn, remember and use everyday English.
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

        <Link
          href="/writing"
          className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <PenLine className="mb-2 size-6 text-primary" />
              <CardTitle className="flex items-center justify-between text-lg">
                Writing
                <ChevronRight className="size-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                Write about a subject, mixing in French when you&apos;re stuck,
                and get a natural English version back.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link
          href="/picture"
          className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <ImageIcon className="mb-2 size-6 text-primary" />
              <CardTitle className="flex items-center justify-between text-lg">
                Describe a picture
                <ChevronRight className="size-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                Describe everything you see in a photo, in as much detail as you
                can, and get it corrected.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link
          href="/translation"
          className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <Languages className="mb-2 size-6 text-primary" />
              <CardTitle className="flex items-center justify-between text-lg">
                Daily translation
                <ChevronRight className="size-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                Five French sentences a day to translate into natural English,
                corrected every night.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link
          href="/grammar"
          className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <GraduationCap className="mb-2 size-6 text-primary" />
              <CardTitle className="flex items-center justify-between text-lg">
                Grammar use
                <ChevronRight className="size-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                See every pattern at a glance, then read stories and dialogues
                that use them.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link
          href="/catches"
          className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <Ear className="mb-2 size-6 text-primary" />
              <CardTitle className="flex items-center justify-between text-lg">
                My catches
                <ChevronRight className="size-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                Keep the phrases you hear, and find out when to use them
                yourself.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
        <Link
          href="/books"
          className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Card className="h-full transition-colors hover:bg-muted/50">
            <CardHeader>
              <BookMarked className="mb-2 size-6 text-primary" />
              <CardTitle className="flex items-center justify-between text-lg">
                Learn English with books
                <ChevronRight className="size-4 text-muted-foreground" />
              </CardTitle>
              <CardDescription>
                Read a book page by page, and tap the underlined parts to
                understand them.
              </CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </main>
  )
}
