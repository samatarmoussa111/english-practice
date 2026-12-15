import { ShadowingScene } from "@/components/shadowing-scene"

export default async function ShadowingScenePage({
  params,
}: {
  params: Promise<{ category: string; scene: string }>
}) {
  const { category, scene } = await params
  return <ShadowingScene category={category} scene={scene} />
}
