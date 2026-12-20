import { CheckCircle2, Copy, Eye, HandCoins, MoreHorizontal, Pencil, Printer, RotateCcw } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { APP_ROUTES } from "@/routes/paths"
import { useQuickStatus } from "../hooks"
import { TYPE_LABEL } from "../lib/labels"
import type { InvoiceSummary } from "../types"

export function InvoiceRowMenu({ invoice }: { invoice: InvoiceSummary }) {
  const navigate = useNavigate()
  const status = useQuickStatus()
  const label = `${TYPE_LABEL[invoice.type]} ${invoice.numberFormatted}`
  const isVoid = invoice.status === "VOID"

  const setStatus = (next: "PAID" | "UNPAID") =>
    status.mutate(
      { id: invoice.id, status: next },
      {
        onSuccess: () => toast.success(`${label} marked ${next === "PAID" ? "paid" : "unpaid"}`),
        onError: (error) => toast.error(errorMessage(error)),
      },
    )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${label}`} onClick={(event) => event.stopPropagation()}>
          <MoreHorizontal aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
        <DropdownMenuItem onSelect={() => navigate(APP_ROUTES.invoice(invoice.id))}>
          <Eye aria-hidden="true" /> Open
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate(`${APP_ROUTES.invoice(invoice.id)}?print=1`)}>
          <Printer aria-hidden="true" /> Print / PDF
        </DropdownMenuItem>
        {!isVoid ? (
          <DropdownMenuItem onSelect={() => navigate(APP_ROUTES.editInvoice(invoice.id))}>
            <Pencil aria-hidden="true" /> Edit
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onSelect={() => navigate(`${APP_ROUTES.newInvoice}?type=${invoice.type}&from=${invoice.id}`)}>
          <Copy aria-hidden="true" /> Duplicate as new
        </DropdownMenuItem>
        {!isVoid ? (
          <>
            <DropdownMenuSeparator />
            {invoice.type === "INVOICE" && invoice.status === "UNPAID" ? (
              <DropdownMenuItem onSelect={() => navigate(`${APP_ROUTES.invoice(invoice.id)}?pay=1`)}>
                <HandCoins aria-hidden="true" /> Record payment
              </DropdownMenuItem>
            ) : null}
            {invoice.status === "PAID" ? (
              <DropdownMenuItem disabled={status.isPending} onSelect={() => setStatus("UNPAID")}>
                <RotateCcw aria-hidden="true" /> Mark unpaid
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem disabled={status.isPending} onSelect={() => setStatus("PAID")}>
                <CheckCircle2 aria-hidden="true" /> Mark paid
              </DropdownMenuItem>
            )}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
