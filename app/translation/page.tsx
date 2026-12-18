import { TranslationList } from "@/components/translation-list"

export default async function TranslationPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const { view } = await searchParams
  return <TranslationList view={view === "history" ? "history" : "new"} />
}
