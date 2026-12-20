import { cn } from "@/lib/utils"
import { STATUS_LABEL, TYPE_LABEL } from "../lib/labels"
import type { InvoiceStatus, InvoiceType } from "../types"

const STATUS_STYLE: Record<InvoiceStatus, string> = {
  PAID: "bg-success-soft text-success",
  UNPAID: "bg-warning-soft text-warning",
  VOID: "bg-muted text-subtle line-through decoration-1",
}

export function StatusBadge({ status, className }: { status: InvoiceStatus; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold", STATUS_STYLE[status], className)}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  )
}

export function TypeBadge({ type, className }: { type: InvoiceType; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em]",
        type === "PROFORMA" ? "bg-ink text-white dark:bg-foreground/15 dark:text-foreground" : "bg-brand-soft text-brand-text",
        className,
      )}
    >
      {TYPE_LABEL[type]}
    </span>
  )
}
