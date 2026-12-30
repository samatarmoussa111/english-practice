import { cn } from "@/lib/utils"

// Texte d'explication : *italique* pour les exemples, **gras** pour les mots
// clés, [[to]] pour une préposition à retenir. Les marques ne s'imbriquent pas.
export function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <p className={cn("text-sm leading-relaxed", className)}>
      <Marked text={text} />
    </p>
  )
}

export function Marked({ text }: { text: string }) {
  const parts = text.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((p, i) =>
    p.startsWith("[[") ? (
      <mark
        key={i}
        className="rounded bg-sky-100 px-1 font-semibold text-sky-800 dark:bg-sky-400/20 dark:text-sky-200"
      >
        {p.slice(2, -2)}
      </mark>
    ) : p.startsWith("**") ? (
      <strong key={i}>{p.slice(2, -2)}</strong>
    ) : p.startsWith("*") ? (
      <em key={i} lang="en">
        {p.slice(1, -1)}
      </em>
    ) : (
      p
    )
  )
}
