// Note d'une traduction : Meaning 40 %, Grammar 30 %, Natural 30 %
export type Score = { meaning: number; grammar: number; natural: number }

export function totalScore(s: Score) {
  return Math.round(s.meaning * 0.4 + s.grammar * 0.3 + s.natural * 0.3)
}

export function scoreColor(n: number) {
  return n >= 90
    ? "text-emerald-600 dark:text-emerald-400"
    : n >= 70
      ? "text-amber-600 dark:text-amber-400"
      : "text-rose-600 dark:text-rose-400"
}
