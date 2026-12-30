"use client"

import {
  createContext,
  useContext,
  useState,
  useSyncExternalStore,
} from "react"
import { useQuery } from "convex/react"

import { api } from "@/convex/_generated/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const KEY = "books-code"
const CHANGED = "books-code-changed"

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(CHANGED, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(CHANGED, onChange)
  }
}

const CodeContext = createContext("")

// Le code d'accès, à passer aux requêtes sur les livres
export const useBookCode = () => useContext(CodeContext)

// N'affiche son contenu qu'avec le bon code, retenu sur l'appareil.
// La vraie vérification se fait dans Convex, à chaque requête.
export function BookGate({ children }: { children: React.ReactNode }) {
  const code = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) ?? "",
    () => null // rendu serveur : code pas encore connu
  )
  const valid = useQuery(api.books.checkCode, code ? { code } : "skip")

  if (code === null || (code && valid === undefined)) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />
  }
  if (!code || !valid) return <CodeForm wrong={!!code} />
  return <CodeContext value={code}>{children}</CodeContext>
}

function CodeForm({ wrong }: { wrong: boolean }) {
  const [value, setValue] = useState("")

  return (
    <form
      className="flex max-w-sm flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault()
        localStorage.setItem(KEY, value.trim())
        window.dispatchEvent(new Event(CHANGED))
      }}
    >
      <Label htmlFor="books-code">Access code</Label>
      <Input
        id="books-code"
        type="password"
        autoComplete="current-password"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-invalid={wrong}
        aria-describedby="books-code-help"
      />
      <p
        id="books-code-help"
        className={
          wrong ? "text-sm text-destructive" : "text-sm text-muted-foreground"
        }
      >
        {wrong
          ? "That's not the right code. Try again."
          : "You only need to enter it once on this device."}
      </p>
      <Button type="submit" className="w-fit" disabled={!value.trim()}>
        Open my books
      </Button>
    </form>
  )
}
