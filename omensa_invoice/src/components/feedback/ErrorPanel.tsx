import { AlertTriangle } from "lucide-react"
import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** A failed request, said plainly, with a retry. */
export function ErrorPanel({ error, onRetry, className }: { error: unknown; onRetry?: () => void; className?: string }) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 rounded-2xl border border-dashed border-input bg-card px-6 py-10 text-center", className)}>
      <AlertTriangle className="size-6 text-brand-text" aria-hidden="true" />
      <p className="max-w-md text-sm font-semibold">{errorMessage(error, "This couldn't be loaded.")}</p>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  )
}
