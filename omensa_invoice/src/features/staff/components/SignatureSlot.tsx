import { PenLine, Trash2, Upload } from "lucide-react"
import { isAxiosError } from "axios"
import { useRef, useState } from "react"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useRemoveSignature, useUploadSignature } from "../hooks"
import { useSignature } from "../signature"
import { prepareSignature } from "../signature-image"

/**
 * A person's signature as it prints: on white paper, above their signature line. Empty, it is a
 * placeholder waiting for one. Upload takes a photo or scan and cleans it up first.
 */
export function SignatureSlot({ user, line, editable = true }: { user: { id: string; name: string; hasSignature: boolean }; line?: string; editable?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const signature = useSignature(user.hasSignature ? user.id : null)
  const upload = useUploadSignature(user.id)
  const remove = useRemoveSignature(user.id)
  const [working, setWorking] = useState(false)
  const busy = working || upload.isPending || remove.isPending
  const src = user.hasSignature ? signature.data : null

  const choose = async (file: File | undefined) => {
    if (!file) return
    setWorking(true)
    try {
      const { png } = await prepareSignature(file)
      await upload.mutateAsync(png)
      toast.success(`${user.name}'s signature saved`, { description: "It prints on every invoice that names them." })
    } catch (error) {
      toast.error(isAxiosError(error) || !(error instanceof Error) ? errorMessage(error, "The signature couldn't be saved.") : error.message)
    } finally {
      setWorking(false)
    }
  }

  return (
    <div className="grid gap-3">
      <div className={cn("rounded-xl px-5 pb-3 pt-4", src ? "bg-white" : "border-2 border-dashed border-input bg-muted/60")}>
        <div className="flex h-16 items-end justify-center">
          {src ? (
            <img src={src} alt={`${user.name}'s signature`} className="max-h-16 max-w-full" />
          ) : user.hasSignature && signature.isLoading ? (
            <span className="text-xs text-subtle">Loading…</span>
          ) : (
            <span className="flex items-center gap-1.5 pb-2 text-[13px] font-semibold text-subtle">
              <PenLine className="size-4" aria-hidden="true" /> No signature yet
            </span>
          )}
        </div>
        <div className={cn("mt-1 flex justify-between gap-3 border-t pt-1.5 text-xs", src ? "border-[#1a1a18] text-[#1a1a18]" : "border-input text-muted-foreground")}>
          <b className="truncate">{user.name}</b>
          {line ? <span className={src ? "text-[#8a8680]" : ""}>{line}</span> : null}
        </div>
      </div>
      {editable ? (
        <div className="flex flex-wrap gap-2">
          <input ref={input} type="file" accept="image/*" hidden onChange={(event) => { void choose(event.target.files?.[0]); event.target.value = "" }} />
          <Button size="sm" variant={src ? "outline" : "default"} disabled={busy} onClick={() => input.current?.click()}>
            <Upload aria-hidden="true" />
            {working || upload.isPending ? "Saving…" : src ? "Replace" : "Upload signature"}
          </Button>
          {src ? (
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              onClick={() =>
                remove.mutate(undefined, {
                  onSuccess: () => toast.success(`${user.name}'s signature removed`),
                  onError: (error) => toast.error(errorMessage(error)),
                })
              }
            >
              <Trash2 aria-hidden="true" /> Remove
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
