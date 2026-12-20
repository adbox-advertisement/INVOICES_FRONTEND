import { cn } from "@/lib/utils"
import type { ReceiptStatus } from "../types"

export function ReceiptStatusBadge({ status, className }: { status: ReceiptStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold", status === "ISSUED" ? "bg-success-soft text-success" : "bg-muted text-subtle line-through decoration-1", className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {status === "ISSUED" ? "Issued" : "Void"}
    </span>
  )
}
