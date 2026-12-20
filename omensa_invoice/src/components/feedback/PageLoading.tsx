import { OmensaMark } from "@/components/brand/OmensaLogo"

export function PageLoading() {
  return (
    <div role="status" className="flex min-h-[60svh] flex-col items-center justify-center gap-3 text-muted-foreground">
      <OmensaMark className="h-10 w-auto animate-pulse" />
      <span className="text-sm font-semibold">Loading…</span>
    </div>
  )
}
