import { BackLink } from "@/components/back-link"
import { NavCard } from "@/components/nav-card"
import { times } from "@/lib/grammar"

export default function GrammarPage() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-8 px-4 py-12">
      <header className="flex flex-col gap-4">
        <BackLink href="/" label="Home" />
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">Grammar use</h1>
          <p className="text-muted-foreground">
            See every pattern at a glance, then read stories and dialogues that
            use them.
          </p>
        </div>
      </header>

      <ul className="flex flex-col gap-3">
        {times.map((t) => (
          <li key={t.slug}>
            <NavCard
              href={t.structures.length ? `/grammar/${t.slug}` : undefined}
              title={t.title}
              summary={t.summary}
            />
          </li>
        ))}
      </ul>
    </main>
  )
}
