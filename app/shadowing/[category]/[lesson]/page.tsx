import { ShadowingPlayer } from "@/components/shadowing-player"

export default async function ShadowingLessonPage({
  params,
}: {
  params: Promise<{ category: string; lesson: string }>
}) {
  const { category, lesson } = await params
  return <ShadowingPlayer category={category} lesson={lesson} />
}
