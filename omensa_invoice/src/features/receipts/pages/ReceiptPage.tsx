import { ArrowLeft, Ban, FileText, Printer } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useParams, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { errorMessage, errorStatus } from "@/api/errors"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { PageLoading } from "@/components/feedback/PageLoading"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Textarea } from "@/components/ui/input"
import { useCurrentUser } from "@/features/auth"
import { useSettings, type CompanySettings } from "@/features/settings"
import { ShareOnWhatsApp } from "@/features/sharing"
import { formatDate, formatDateTime } from "@/lib/dates"
import { formatGHS } from "@/lib/money"
import { usePrintTitle } from "@/lib/use-print-title"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import { ReceiptStatusBadge } from "../components/ReceiptStatusBadge"
import { ReceiptDocument } from "../document/ReceiptDocument"
import { useReceipt, useVoidReceipt } from "../hooks"
import { METHOD_LABEL, paymentFor, receiptTitle, REFERENCE_LABEL } from "../lib"
import type { Receipt } from "../types"

export function ReceiptPage() {
  const { id = "" } = useParams()
  const receipt = useReceipt(id)
  const settings = useSettings()

  if (receipt.isError || settings.isError) {
    const status = errorStatus(receipt.error)
    return (
      <div className="px-4 py-10 sm:px-6 lg:px-8">
        {status === 404 || status === 400 ? (
          <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <h1 className="text-lg font-extrabold">That receipt doesn't exist</h1>
            <p className="text-sm text-muted-foreground">The link may be wrong, or it was typed by hand.</p>
            <Button variant="outline" asChild>
              <Link to={APP_ROUTES.receipts}>Back to receipts</Link>
            </Button>
          </Card>
        ) : (
          <ErrorPanel error={receipt.error ?? settings.error} onRetry={() => void (receipt.isError ? receipt.refetch() : settings.refetch())} />
        )}
      </div>
    )
  }
  if (!receipt.data || !settings.data) return <PageLoading />
  return <ReceiptView receipt={receipt.data} settings={settings.data} />
}

function ReceiptView({ receipt, settings }: { receipt: Receipt; settings: CompanySettings }) {
  const [params, setParams] = useSearchParams()
  const user = useCurrentUser()
  const [voidOpen, setVoidOpen] = useState(false)
  const isVoid = receipt.status === "VOID"
  const label = `Receipt ${receipt.numberFormatted}`

  usePrintTitle(receiptTitle(receipt))
  useEffect(() => {
    document.title = `${label} · ${receipt.receivedFrom.name} | Omensa Invoicing`
  }, [label, receipt.receivedFrom.name])

  // "Issue & print" lands here with ?print=1: print once it's drawn.
  const printed = useRef(false)
  useEffect(() => {
    if (params.get("print") !== "1" || printed.current) return
    printed.current = true
    const timer = window.setTimeout(() => {
      void document.fonts?.ready.then(() => window.print())
      setParams((current) => { const next = new URLSearchParams(current); next.delete("print"); return next }, { replace: true })
    }, 350)
    return () => window.clearTimeout(timer)
  }, [params, setParams])

  const referenceLabel = REFERENCE_LABEL[receipt.method]
  const rows: Array<[string, ReactNode]> = [
    ["Received", formatDate(receipt.receivedOn)],
    ["Paid by", METHOD_LABEL[receipt.method]],
    ...(referenceLabel ? [[referenceLabel, receipt.reference || "—"] as [string, ReactNode]] : []),
    ["Received by", receipt.receivedBy?.name || "—"],
    ["Issued", formatDateTime(receipt.createdAt)],
  ]

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to={APP_ROUTES.receipts} className="mb-1 -ml-1 inline-flex min-h-10 px-1 items-center gap-1.5 text-[13px] font-bold text-muted-foreground outline-none hover:text-foreground focus-visible:underline">
            <ArrowLeft className="size-4" aria-hidden="true" /> Receipts
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight md:text-[28px]">{label}</h1>
            <ReceiptStatusBadge status={receipt.status} />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            From <b className="text-foreground">{receipt.receivedFrom.name}</b> · {paymentFor(receipt).toLowerCase()} of invoice {receipt.invoice.numberFormatted} · <b className="text-foreground tabular-nums">{formatGHS(receipt.amountPesewas)}</b>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link to={APP_ROUTES.invoice(receipt.invoice.id)}>
              <FileText aria-hidden="true" /> Invoice {receipt.invoice.numberFormatted}
            </Link>
          </Button>
          {user.data?.role === "ADMIN" && !isVoid ? (
            <Button variant="destructive" onClick={() => setVoidOpen(true)}>
              <Ban aria-hidden="true" /> Void
            </Button>
          ) : null}
          {/* A receipt never changes once issued, except by being voided. */}
          <ShareOnWhatsApp kind="receipts" id={receipt.id} version={receipt.status} />
          <Button onClick={() => window.print()}>
            <Printer aria-hidden="true" /> Print / PDF
          </Button>
        </div>
      </div>

      {isVoid ? (
        <p role="status" className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-text">
          Voided {formatDateTime(receipt.voidedAt)}{receipt.voidReason ? <> — “{receipt.voidReason}”</> : null}. Its invoice owes this amount again; the number stays used.
        </p>
      ) : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="rounded-2xl bg-[#E6E4E1] p-3 dark:bg-[#0C0B0B] max-xl:order-2 sm:p-8">
          <ReceiptDocument receipt={receipt} settings={settings} printable className="mx-auto max-w-[820px]" />
          <p className="mt-3 text-center text-[11px] font-bold text-[#6b6863] dark:text-subtle">A5 landscape · half an A4 sheet</p>
        </div>
        <Card className="overflow-hidden max-xl:order-1 xl:sticky xl:top-6">
          <div className="bg-ink px-5 py-4 text-white">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-white/55">Amount received</p>
            <p className={cn("mt-1 text-[26px] font-black tabular-nums", isVoid && "line-through opacity-60")}>{formatGHS(receipt.amountPesewas)}</p>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 p-5 text-sm">
            {rows.map(([term, value]) => (
              <div key={term} className="contents">
                <dt className="text-muted-foreground">{term}</dt>
                <dd className="truncate text-right font-bold">{value}</dd>
              </div>
            ))}
            <div className="col-span-2 mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-border pt-3">
              <dt className="text-muted-foreground">Invoice total</dt>
              <dd className="text-right font-bold tabular-nums">{formatGHS(receipt.invoiceTotalPesewas)}</dd>
              <dt className="text-muted-foreground">Balance after</dt>
              <dd className={cn("text-right font-extrabold tabular-nums", receipt.balanceAfterPesewas ? "text-brand-text" : "text-success")}>{receipt.balanceAfterPesewas ? formatGHS(receipt.balanceAfterPesewas) : "Paid in full"}</dd>
            </div>
          </dl>
          {receipt.notes ? <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">{receipt.notes}</p> : null}
        </Card>
      </div>

      {user.data?.role === "ADMIN" ? <VoidReceiptDialog receipt={receipt} open={voidOpen} onOpenChange={setVoidOpen} /> : null}
    </div>
  )
}

function VoidReceiptDialog({ receipt, open, onOpenChange }: { receipt: Receipt; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [reason, setReason] = useState("")
  const voidReceipt = useVoidReceipt(receipt.id)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Void receipt {receipt.numberFormatted}?</DialogTitle>
        <DialogDescription>
          Invoice {receipt.invoice.numberFormatted} will owe {formatGHS(receipt.amountPesewas)} again. The receipt stays on record marked VOID, so its number is never reused. This can't be undone.
        </DialogDescription>
        <Field label="Reason (optional)">
          <Textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} placeholder="e.g. Cheque bounced" />
        </Field>
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline">Keep it</Button>
          </DialogClose>
          <Button
            disabled={voidReceipt.isPending}
            onClick={() =>
              voidReceipt.mutate(reason.trim() || null, {
                onSuccess: () => {
                  toast.success(`Receipt ${receipt.numberFormatted} voided`)
                  onOpenChange(false)
                },
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            <Ban aria-hidden="true" />
            {voidReceipt.isPending ? "Voiding…" : "Void it"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
