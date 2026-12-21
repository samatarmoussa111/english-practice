import { cn } from "@/lib/utils"

// Texte d'explication : *italique* pour les exemples, **gras** pour les mots clés
export function Prose({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return (
    <p className={cn("text-sm leading-relaxed", className)}>
      {parts.map((p, i) =>
        p.startsWith("**") ? (
          <strong key={i}>{p.slice(2, -2)}</strong>
        ) : p.startsWith("*") ? (
          <em key={i} lang="en">
            {p.slice(1, -1)}
          </em>
        ) : (
          p
        )
      )}
    </p>
  )
}
