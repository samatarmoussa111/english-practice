// Lit un texte à voix haute avec la voix anglaise du navigateur.
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = "en-US"
  utterance.rate = 0.9
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang === "en-US")
  if (voice) utterance.voice = voice
  window.speechSynthesis.speak(utterance)
}
