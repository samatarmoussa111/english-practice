import { DescriptionResult } from "@/components/description-result"

export default async function DescriptionResultPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <DescriptionResult id={id} />
}
