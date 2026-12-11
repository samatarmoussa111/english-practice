import { VocabDeck } from "@/components/vocab-deck"

export default async function ThemePage({
  params,
}: {
  params: Promise<{ theme: string }>
}) {
  const { theme } = await params
  return <VocabDeck themeSlug={theme} />
}
