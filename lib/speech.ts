// Lit un texte à voix haute avec une voix anglaise (américaine) du navigateur.
// `rate` : 0.9 par défaut, plus bas pour une lecture lente.
// `voice` : pour donner à chaque personnage sa propre voix (sexe, numéro de
// voix dans ce sexe, hauteur). La promesse se termine quand la lecture est finie.

export type Voice = {
  gender?: "male" | "female"
  index?: number
  pitch?: number
}

// Voix gadget ou très robotiques livrées avec macOS : jamais utilisées
const NOVELTY = new Set([
  "Albert",
  "Bad News",
  "Bahh",
  "Bells",
  "Boing",
  "Bubbles",
  "Cellos",
  "Fred",
  "Good News",
  "Jester",
  "Junior",
  "Kathy",
  "Organ",
  "Ralph",
  "Superstar",
  "Trinoids",
  "Whisper",
  "Wobble",
  "Zarvox",
])
const MALE =
  /\b(Eddy|Grandpa|Reed|Rocko|Alex|Aaron|Evan|Nathan|Tom|Guy|David|Mark|Andrew|Brian|Christopher|Eric|Roger|Steffan|Davis|Tony|Jason)\b|male/i

// Le navigateur charge ses voix après le premier appel : on le fait dès
// l'ouverture de la page pour que le premier clic ait déjà la bonne voix.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  window.speechSynthesis.getVoices()
}

// Voix par défaut : les plus naturelles d'abord. L'ordre du navigateur change
// d'un appareil à l'autre et peut mettre une voix robotique en premier.
const PREFERRED = [/Premium|Enhanced|Natural/i, /^Google US/, /^Samantha/]

function bestVoice(voices: SpeechSynthesisVoice[]) {
  for (const pattern of PREFERRED) {
    const found = voices.find((v) => pattern.test(v.name))
    if (found) return found
  }
  return voices[0]
}

function englishVoices() {
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.replace("_", "-") === "en-US" && !NOVELTY.has(v.name))
}

function pickVoice({ gender, index = 0 }: Voice) {
  const all = englishVoices()
  if (!all.length) return undefined
  if (!gender) return bestVoice(all)
  const isMale = (v: SpeechSynthesisVoice) =>
    MALE.test(v.name) && !/female/i.test(v.name)
  const pool = all.filter((v) => (gender === "male" ? isMale(v) : !isMale(v)))
  // Les voix « Grandma / Grandpa » en dernier choix
  const voices = (pool.length ? pool : all).sort(
    (a, b) => +/^Grand/.test(a.name) - +/^Grand/.test(b.name)
  )
  return voices[index % voices.length]
}

export function speak(
  text: string,
  rate = 0.9,
  voice: Voice = {}
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve()
  }
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = "en-US"
  utterance.rate = rate
  utterance.pitch = voice.pitch ?? 1
  const chosen = pickVoice(voice)
  if (chosen) utterance.voice = chosen
  return new Promise((resolve) => {
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    window.speechSynthesis.speak(utterance)
  })
}
