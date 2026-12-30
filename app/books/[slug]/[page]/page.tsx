import { notFound } from "next/navigation"

import { BackLink } from "@/components/back-link"
import { BookGate } from "@/components/book-gate"
import { BookReader } from "@/components/book-reader"

export default async function BookPage({
  params,
}: {
  params: Promise<{ slug: string; page: string }>
}) {
  const { slug, page } = await params
  if (!/^\d{1,5}$/.test(page)) notFound()

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <BackLink href="/books" label="Books" />
      <BookGate>
        <BookReader slug={slug} number={Number(page)} />
      </BookGate>
    </main>
  )
}
