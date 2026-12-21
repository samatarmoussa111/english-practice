"use client"

import { useState } from "react"
import { useMutation, useQuery } from "convex/react"
import { Plus, X } from "lucide-react"

import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

export function Takeaways({ story }: { story: string }) {
  const list = useQuery(api.grammar.listTakeaways, { story })
  const add = useMutation(api.grammar.addTakeaway)
  const remove = useMutation(api.grammar.removeTakeaway)
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    // On vide le champ tout de suite pour enchaîner les ajouts
    const value = text
    setText("")
    try {
      await add({ story, text: value })
    } catch {
      setText(value)
      setError("Couldn't save it. Try again.")
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-xl border p-4">
      <h2 className="text-lg font-semibold">My takeaways</h2>

      {list && list.length > 0 && (
        <ul className="flex flex-col gap-1">
          {list.map((t) => (
            <li
              key={t._id}
              className="group flex items-center gap-2 rounded-lg px-2 py-1 hover:bg-muted/50"
            >
              <span lang="en" className="flex-1">
                {t.text}
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${t.text}`}
                onClick={() => remove({ id: t._id })}
                className="text-muted-foreground"
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="flex gap-2">
        <Input
          lang="en"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="A word or expression you want to keep…"
          spellCheck={false}
          className="h-10"
        />
        <Button type="submit" disabled={!text.trim()} className="h-10">
          <Plus data-icon="inline-start" /> Add
        </Button>
      </form>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </section>
  )
}
