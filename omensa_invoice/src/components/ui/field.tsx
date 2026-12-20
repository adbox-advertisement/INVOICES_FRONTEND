import type { ComponentProps, ReactNode } from "react"
import { cn } from "@/lib/utils"

/** A label above its control. Wrap the control so clicking the label focuses it. */
export function Field({ label, hint, className, children, ...props }: Omit<ComponentProps<"label">, "children"> & { label: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)} {...props}>
      <span className="text-xs font-semibold text-muted-foreground">{label}</span>
      {children}
      {hint ? <span className="text-xs text-subtle">{hint}</span> : null}
    </label>
  )
}

/** Small caps section heading, as the invoice editor cards use. */
export function SectionLabel({ className, ...props }: ComponentProps<"h2">) {
  return <h2 className={cn("text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground", className)} {...props} />
}
