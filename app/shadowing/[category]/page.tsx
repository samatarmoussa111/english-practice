import { ShadowingCategory } from "@/components/shadowing-category"

export default async function ShadowingCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  return <ShadowingCategory slug={category} />
}
