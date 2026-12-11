import { WritingResult } from "@/components/writing-result"

export default async function WritingResultPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <WritingResult id={id} />
}
