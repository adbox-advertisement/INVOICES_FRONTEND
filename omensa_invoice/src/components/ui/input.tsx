import type { ComponentProps } from "react"
import { cn } from "@/lib/utils"

export const fieldClass =
  "w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base font-medium sm:text-sm text-foreground transition-[border-color,box-shadow] outline-none placeholder:text-subtle placeholder:font-medium focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-brand aria-invalid:ring-3 aria-invalid:ring-brand/15"

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input data-slot="input" className={cn(fieldClass, "h-10", className)} {...props} />
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldClass, "min-h-[72px] resize-y py-2.5 leading-relaxed", className)} {...props} />
}
