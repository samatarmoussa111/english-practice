// Compare la phrase modèle avec ce que la reconnaissance vocale a entendu.
// Renvoie chaque mot de la phrase modèle, marqué « dit » ou non, et un score.

export type WordResult = { word: string; said: boolean }

// Mot réduit à l'essentiel pour comparer : minuscules, sans ponctuation
function normalize(word: string) {
  return word
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9']/g, "")
}

export function compareWords(target: string, heard: string) {
  const words = target.split(/\s+/).filter(Boolean)
  // « twenty-five » se compare comme « twenty » + « five »
  const parts = words.flatMap((w, owner) =>
    w.split("-").map((p) => ({ owner, text: normalize(p) }))
  )
  const a = parts.map((p) => p.text)
  const b = heard
    .split(/[\s-]+/)
    .map(normalize)
    .filter(Boolean)

  // Plus longue sous-suite commune : les mots dits dans le bon ordre
  const dp = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0)
  )
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      dp[i][j] =
        a[i] && a[i] === b[j]
          ? dp[i + 1][j + 1] + 1
          : Math.max(dp[i + 1][j], dp[i][j + 1])
    }
  }
  const said = new Array<boolean>(a.length).fill(false)
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] && a[i] === b[j]) {
      said[i] = true
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) i++
    else j++
  }

  // Un mot est dit si toutes ses parties le sont ; la ponctuation seule ne compte pas
  const wordSaid = words.map((_, owner) =>
    parts.every((p, k) => p.owner !== owner || !p.text || said[k])
  )
  const counted = words.filter((w) => normalize(w)).length
  const ok = words.filter((w, k) => normalize(w) && wordSaid[k]).length
  return {
    words: words.map((word, k) => ({ word, said: wordSaid[k] })),
    score: counted ? Math.round((ok / counted) * 100) : 0,
  }
}
