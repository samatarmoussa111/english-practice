"use client"

import { useEffect, useRef, useState } from "react"

// ---- Enregistrement de la voix + reconnaissance vocale (Chrome) ----

type Recognition = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: (e: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>
  }) => void
  onerror: () => void
  start: () => void
  stop: () => void
}

function getRecognition(): Recognition | null {
  if (typeof window === "undefined") return null
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition
    webkitSpeechRecognition?: new () => Recognition
  }
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  return Ctor ? new Ctor() : null
}

export function useRecorder() {
  const [recording, setRecording] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const [transcript, setTranscript] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [canScore, setCanScore] = useState(true)
  const mediaRecorder = useRef<MediaRecorder | null>(null)
  const recognition = useRef<Recognition | null>(null)
  const heard = useRef("")
  const audio = useRef<HTMLAudioElement | null>(null)

  // Libérer l'ancien enregistrement
  useEffect(() => {
    return () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl)
    }
  }, [audioUrl])

  async function start() {
    setError(null)
    window.speechSynthesis?.cancel()
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      setError(
        "The microphone is blocked. Allow it in your browser settings and try again."
      )
      return
    }
    const chunks: Blob[] = []
    const rec = new MediaRecorder(stream)
    rec.ondataavailable = (e) => chunks.push(e.data)
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop())
      setAudioUrl(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })))
    }
    rec.start()
    mediaRecorder.current = rec

    // Score automatique si le navigateur sait transcrire
    heard.current = ""
    setTranscript(null)
    const r = getRecognition()
    setCanScore(!!r)
    if (r) {
      r.lang = "en-US"
      r.interimResults = false
      r.continuous = true
      r.onresult = (e) => {
        heard.current = Array.from(e.results)
          .map((res) => res[0].transcript)
          .join(" ")
      }
      r.onerror = () => {}
      try {
        r.start()
        recognition.current = r
      } catch {
        recognition.current = null
      }
    }
    setRecording(true)
  }

  function stop() {
    mediaRecorder.current?.stop()
    setRecording(false)
    const r = recognition.current
    if (r) {
      // Laisser le temps au dernier résultat d'arriver
      r.stop()
      setTimeout(() => setTranscript(heard.current), 600)
      recognition.current = null
    }
  }

  function play() {
    if (!audioUrl) return
    audio.current?.pause()
    audio.current = new Audio(audioUrl)
    audio.current.play()
  }

  return { recording, audioUrl, transcript, error, canScore, start, stop, play }
}
