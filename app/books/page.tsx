import { BackLink } from "@/components/back-link"
import { BookGate } from "@/components/book-gate"
import { BookList } from "@/components/book-list"

export default function BooksPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href="/" label="Home" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Learn English with books
          </h1>
          <p className="text-muted-foreground">
            Read page by page, and tap the underlined parts to understand them.
          </p>
        </div>
      </header>
      <BookGate>
        <BookList />
      </BookGate>
    </main>
  )
}
