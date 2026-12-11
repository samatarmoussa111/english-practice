import { Badge } from "@/components/ui/badge"

export function StatusBadge({ status }: { status: "pending" | "corrected" }) {
  return status === "corrected" ? (
    <Badge>Corrected</Badge>
  ) : (
    <Badge variant="outline">Waiting for correction</Badge>
  )
}
