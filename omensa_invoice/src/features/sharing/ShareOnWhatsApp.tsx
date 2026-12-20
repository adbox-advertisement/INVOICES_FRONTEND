import { AlertTriangle, ChevronDown, Download, Loader2, MessageCircle, Users } from "lucide-react"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { saveFile } from "./api"
import { canShareFile, useShareKit } from "./hooks"
import type { ShareKind } from "./types"

/**
 * Sends the document's PDF on WhatsApp from this phone or computer. Where the browser can, the
 * device's share menu takes the file itself: pick WhatsApp, then the contact. Where it can't, the
 * PDF is downloaded and the customer's chat opens with the message ready, for the file to be
 * dragged in (WhatsApp's chat links carry text only).
 */
export function ShareOnWhatsApp({ kind, id, version }: { kind: ShareKind; id: string; version: string }) {
  const { details, file, error, retry } = useShareKit(kind, id, version)
  const ready = Boolean(details && file)
  const viaShareMenu = canShareFile(file)

  const downloadAndOpen = (url: string) => {
    if (!file) return
    saveFile(file)
    window.open(url, "_blank", "noopener")
    toast.success(`${file.name} downloaded`, {
      description: "Attach it in the WhatsApp chat that opened: drag it in, or use the paperclip.",
    })
  }

  // Everything below runs straight from the tap or click, with nothing awaited first: phones only
  // open the share sheet, and browsers only allow the new tab, while that tap still counts.
  const share = () => {
    if (error) {
      toast.error(errorMessage(error, "The PDF couldn't be prepared."))
      retry()
      return
    }
    if (!details || !file) return
    if (viaShareMenu) {
      // The file alone: given a file and text together, WhatsApp on iPhones (and some computers)
      // sends only the text. The message goes on the clipboard instead, to paste as the caption;
      // copied first, because opening the share menu uses up the tap the clipboard also needs.
      void navigator.clipboard
        ?.writeText(details.message)
        .then(() => toast("Message copied", { description: "Paste it as the PDF's caption in WhatsApp if you like.", duration: 10_000 }))
        .catch(() => undefined)
      navigator.share({ files: [file] }).catch((reason: unknown) => {
        // Closing the share menu isn't an error.
        if (reason instanceof DOMException && reason.name === "AbortError") return
        toast.error("The share menu didn't open. Use Download PDF and attach it in WhatsApp.")
      })
      return
    }
    downloadAndOpen(details.whatsappUrl ?? details.whatsappChooseContactUrl)
  }

  const phone = details?.recipient.phone
  return (
    <div className="inline-flex">
      <Button
        variant="outline"
        onClick={share}
        disabled={!ready && !error}
        aria-label="Share on WhatsApp"
        title={
          error
            ? "Try again"
            : !ready
              ? "Preparing the PDF…"
              : viaShareMenu
                ? "Send the PDF: pick WhatsApp in the share menu, then the contact"
                : "Download the PDF and open the WhatsApp chat to attach it"
        }
        className="rounded-r-none border-r-0 border-success/40 text-success hover:bg-success-soft"
      >
        {error ? (
          <AlertTriangle aria-hidden="true" />
        ) : ready ? (
          <MessageCircle aria-hidden="true" />
        ) : (
          <Loader2 className="animate-spin" aria-hidden="true" />
        )}
        WhatsApp
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            disabled={!ready}
            aria-label="More ways to send it"
            className="rounded-l-none border-success/40 text-success hover:bg-success-soft"
          >
            <ChevronDown aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {details?.whatsappUrl ? (
            <DropdownMenuItem onSelect={() => downloadAndOpen(details.whatsappUrl!)}>
              <MessageCircle aria-hidden="true" /> Chat with {details.recipient.name}
              {phone ? <span className="ml-1 text-xs text-subtle tabular-nums">{phone}</span> : null}
            </DropdownMenuItem>
          ) : null}
          {details ? (
            <DropdownMenuItem onSelect={() => downloadAndOpen(details.whatsappChooseContactUrl)}>
              <Users aria-hidden="true" /> Choose a WhatsApp contact
            </DropdownMenuItem>
          ) : null}
          <DropdownMenuItem onSelect={() => file && saveFile(file)}>
            <Download aria-hidden="true" /> Download PDF
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
