// Lit un texte à voix haute avec la voix anglaise du navigateur.
// `rate` : 0.9 par défaut, plus bas pour une lecture lente.
// La promesse se termine quand la lecture est finie.
export function speak(text: string, rate = 0.9): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve()
  }
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = "en-US"
  utterance.rate = rate
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang === "en-US")
  if (voice) utterance.voice = voice
  return new Promise((resolve) => {
    utterance.onend = () => resolve()
    utterance.onerror = () => resolve()
    window.speechSynthesis.speak(utterance)
  })
}
