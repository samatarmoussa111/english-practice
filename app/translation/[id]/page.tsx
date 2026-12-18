import { TranslationDetail } from "@/components/translation-detail"

export default async function TranslationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <TranslationDetail id={id} />
}
