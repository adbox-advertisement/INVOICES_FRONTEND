import { ArrowLeft, Ban, CheckCircle2, Copy, FileCheck2, History, MoreHorizontal, Pencil, Printer, RotateCcw } from "lucide-react"
import { useEffect, useRef, useState, type ReactNode } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { errorMessage, errorStatus } from "@/api/errors"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { PageLoading } from "@/components/feedback/PageLoading"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Field } from "@/components/ui/field"
import { Textarea } from "@/components/ui/input"
import { useCurrentUser } from "@/features/auth"
import { useSettings } from "@/features/settings"
import { formatDate, formatDateTime, today } from "@/lib/dates"
import { formatGHS } from "@/lib/money"
import { usePrintTitle } from "@/lib/use-print-title"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import { StatusBadge, TypeBadge } from "../components/Badges"
import { InvoiceDocument } from "../document/InvoiceDocument"
import { invoiceToDocument } from "../document/to-document"
import { useInvoice, useInvoiceEvents, useSetInvoiceStatus, useVoidInvoice } from "../hooks"
import { documentTitle, TYPE_LABEL } from "../lib/labels"
import type { Invoice, InvoiceEvent } from "../types"

export function InvoicePage() {
  const { id = "" } = useParams()
  const invoice = useInvoice(id)
  const settings = useSettings()

  if (invoice.isError || settings.isError) {
    const missing = errorStatus(invoice.error) === 404 || errorStatus(invoice.error) === 400
    return (
      <div className="px-4 py-10 sm:px-6 lg:px-8">
        {missing ? (
          <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <h1 className="text-lg font-extrabold">That document doesn't exist</h1>
            <p className="text-sm text-muted-foreground">The link may be wrong, or it was typed by hand.</p>
            <Button variant="outline" asChild>
              <Link to={APP_ROUTES.history}>Back to the register</Link>
            </Button>
          </Card>
        ) : (
          <ErrorPanel error={invoice.error ?? settings.error} onRetry={() => void (invoice.isError ? invoice.refetch() : settings.refetch())} />
        )}
      </div>
    )
  }
  if (!invoice.data || !settings.data) return <PageLoading />
  return <InvoiceView invoice={invoice.data} settings={settings.data} />
}

function InvoiceView({ invoice, settings }: { invoice: Invoice; settings: NonNullable<ReturnType<typeof useSettings>["data"]> }) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const user = useCurrentUser()
  const setStatus = useSetInvoiceStatus(invoice.id)
  const [voidOpen, setVoidOpen] = useState(false)
  const label = `${TYPE_LABEL[invoice.type]} ${invoice.numberFormatted}`
  const title = documentTitle(invoice)
  const isVoid = invoice.status === "VOID"
  const isAdmin = user.data?.role === "ADMIN"
  const expired = invoice.type === "PROFORMA" && invoice.validUntil !== null && invoice.validUntil < today()

  usePrintTitle(title)
  useEffect(() => {
    document.title = `${label} · ${invoice.billTo.name} | Omensa Invoicing`
  }, [label, invoice.billTo.name])

  // "Save & print" and "Print" from the register land here with ?print=1: print once it's drawn.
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

  const changeStatus = (status: "PAID" | "UNPAID") =>
    setStatus.mutate(status, {
      onSuccess: () => toast.success(`${label} marked ${status === "PAID" ? "paid" : "unpaid"}`),
      onError: (error) => toast.error(errorMessage(error)),
    })

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <Link to={APP_ROUTES.history} className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-bold text-muted-foreground outline-none hover:text-foreground focus-visible:underline">
            <ArrowLeft className="size-4" aria-hidden="true" /> Register
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight md:text-[28px]">
              {label}
            </h1>
            <TypeBadge type={invoice.type} />
            <StatusBadge status={invoice.status} />
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Billed to <b className="text-foreground">{invoice.billTo.name}</b> · {formatDate(invoice.issueDate)} · <b className="text-foreground tabular-nums">{formatGHS(invoice.totalPesewas)}</b>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!isVoid ? (
            <Button variant="outline" asChild>
              <Link to={APP_ROUTES.editInvoice(invoice.id)}>
                <Pencil aria-hidden="true" /> Edit
              </Link>
            </Button>
          ) : null}
          {!isVoid && invoice.type === "INVOICE" ? (
            invoice.status === "PAID" ? (
              <Button variant="outline" disabled={setStatus.isPending} onClick={() => changeStatus("UNPAID")}>
                <RotateCcw aria-hidden="true" /> Mark unpaid
              </Button>
            ) : (
              <Button variant="outline" disabled={setStatus.isPending} onClick={() => changeStatus("PAID")} className="border-success/40 text-success hover:bg-success-soft">
                <CheckCircle2 aria-hidden="true" /> Mark paid
              </Button>
            )
          ) : null}
          {!isVoid && invoice.type === "PROFORMA" ? (
            <Button variant="ink" asChild>
              <Link to={`${APP_ROUTES.newInvoice}?type=INVOICE&from=${invoice.id}`}>
                <FileCheck2 aria-hidden="true" /> Convert to invoice
              </Link>
            </Button>
          ) : null}
          <Button onClick={() => window.print()}>
            <Printer aria-hidden="true" /> Print / PDF
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" aria-label="More actions">
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => navigate(`${APP_ROUTES.newInvoice}?type=${invoice.type}&from=${invoice.id}`)}>
                <Copy aria-hidden="true" /> Duplicate as new {invoice.type === "PROFORMA" ? "pro forma" : "invoice"}
              </DropdownMenuItem>
              {invoice.type === "PROFORMA" && !isVoid && invoice.status !== "PAID" ? (
                <DropdownMenuItem onSelect={() => changeStatus("PAID")}>
                  <CheckCircle2 aria-hidden="true" /> Mark paid
                </DropdownMenuItem>
              ) : null}
              {invoice.type === "PROFORMA" && invoice.status === "PAID" ? (
                <DropdownMenuItem onSelect={() => changeStatus("UNPAID")}>
                  <RotateCcw aria-hidden="true" /> Mark unpaid
                </DropdownMenuItem>
              ) : null}
              {isAdmin && !isVoid ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => setVoidOpen(true)} className="text-brand-text [&_svg]:text-brand-text">
                    <Ban aria-hidden="true" /> Void {invoice.type === "PROFORMA" ? "pro forma" : "invoice"}
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {isVoid ? (
        <Notice tone="void">
          Voided {formatDateTime(invoice.voidedAt)}{invoice.voidReason ? <> — “{invoice.voidReason}”</> : null}. It stays in the register so its number is never reused, and is left out of totals.
        </Notice>
      ) : expired ? (
        <Notice tone="warn">This pro forma expired on {formatDate(invoice.validUntil)}. Duplicate it to quote again at today's prices.</Notice>
      ) : null}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="rounded-2xl bg-[#E6E4E1] p-4 dark:bg-[#0C0B0B] sm:p-8">
          <InvoiceDocument doc={invoiceToDocument(invoice)} settings={settings} printable className="mx-auto max-w-[820px]" />
        </div>
        <div className="grid gap-4 xl:sticky xl:top-6">
          <Details invoice={invoice} />
          <Activity invoiceId={invoice.id} />
        </div>
      </div>

      {isAdmin ? <VoidDialog invoice={invoice} open={voidOpen} onOpenChange={setVoidOpen} /> : null}
    </div>
  )
}

function Notice({ tone, children }: { tone: "void" | "warn"; children: ReactNode }) {
  return (
    <p role="status" className={cn("rounded-xl px-4 py-3 text-sm font-semibold", tone === "void" ? "bg-brand-soft text-brand-text" : "bg-warning-soft text-warning")}>
      {children}
    </p>
  )
}

function Details({ invoice }: { invoice: Invoice }) {
  const rows: Array<[string, ReactNode]> = [
    ["Issued", formatDate(invoice.issueDate)],
    ...(invoice.type === "PROFORMA" ? [["Valid until", formatDate(invoice.validUntil)] as [string, ReactNode]] : []),
    ...(invoice.paidAt && invoice.status === "PAID" ? [["Paid", formatDateTime(invoice.paidAt)] as [string, ReactNode]] : []),
    ["Items", String(invoice.items.length)],
    ["Prepared by", invoice.preparedBy?.name || "—"],
    ["Authorised by", invoice.authorisedBy?.name || "—"],
  ]
  return (
    <Card className="overflow-hidden">
      <div className="bg-ink px-5 py-4 text-white">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-white/55">{invoice.status === "PAID" ? "Amount paid" : "Amount due"}</p>
        <p className={cn("mt-1 text-[26px] font-black tabular-nums", invoice.status === "VOID" && "line-through opacity-60")}>{formatGHS(invoice.totalPesewas)}</p>
      </div>
      <div className="grid gap-4 p-5">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-text">Billed to</p>
          <p className="mt-1 font-extrabold">{invoice.billTo.name}</p>
          {invoice.billTo.phone ? <p className="text-sm text-muted-foreground">{invoice.billTo.phone}</p> : null}
          {invoice.billTo.address ? <p className="whitespace-pre-line text-sm text-muted-foreground">{invoice.billTo.address}</p> : null}
          <Link to={`${APP_ROUTES.history}?search=${encodeURIComponent(invoice.billTo.name)}`} className="mt-1.5 inline-block text-xs font-bold text-brand-text underline-offset-2 hover:underline">
            Their other documents
          </Link>
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 border-t border-border pt-4 text-sm">
          {rows.map(([term, value]) => (
            <div key={term} className="contents">
              <dt className="text-muted-foreground">{term}</dt>
              <dd className="text-right font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        {invoice.sourceId ? (
          <Link to={APP_ROUTES.invoice(invoice.sourceId)} className="rounded-lg bg-muted px-3 py-2 text-[13px] font-semibold outline-none hover:bg-border/60 focus-visible:ring-3 focus-visible:ring-ring/30">
            Copied from an earlier document — open it
          </Link>
        ) : null}
      </div>
    </Card>
  )
}

const EVENT_LABEL: Record<InvoiceEvent["type"], string> = {
  CREATED: "Created",
  UPDATED: "Edited",
  MARKED_PAID: "Marked paid",
  MARKED_UNPAID: "Marked unpaid",
  VOIDED: "Voided",
}

const FIELD_LABEL: Record<string, string> = {
  type: "type",
  number: "number",
  issueDate: "date",
  customer: "customer",
  billToName: "customer",
  billToPhone: "phone",
  billToAddress: "address",
  items: "items",
  discountPesewas: "discount",
  taxRate: "tax rate",
  notes: "notes",
  preparedByName: "prepared by",
  authorisedByName: "authorised by",
  totalPesewas: "total",
}

function changedFields(changes: unknown) {
  if (!changes || typeof changes !== "object") return []
  const fields = Object.keys(changes as object).filter((key) => key !== "reason")
  return [...new Set(fields.map((key) => FIELD_LABEL[key] ?? key.replace(/Pesewas$|Id$/, "").replace(/([A-Z])/g, " $1").toLowerCase()))]
}

function Activity({ invoiceId }: { invoiceId: string }) {
  const events = useInvoiceEvents(invoiceId)
  return (
    <Card className="p-5">
      <h2 className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-muted-foreground">
        <History className="size-4" aria-hidden="true" /> Activity
      </h2>
      {events.isError ? (
        <p className="mt-3 text-sm text-muted-foreground">The history couldn't be loaded.</p>
      ) : !events.data ? (
        <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
      ) : (
        <ol className="mt-4 grid gap-4">
          {[...events.data].reverse().map((event) => {
            const fields = event.type === "UPDATED" ? changedFields(event.changes) : []
            const reason = event.type === "VOIDED" ? (event.changes as { reason?: string } | null)?.reason : undefined
            return (
              <li key={event.id} className="relative grid grid-cols-[12px_1fr] gap-3">
                <span aria-hidden="true" className={cn("mt-1.5 size-2.5 rounded-full ring-4 ring-card", event.type === "MARKED_PAID" ? "bg-success" : event.type === "VOIDED" ? "bg-brand" : "bg-subtle")} />
                <div className="min-w-0 text-sm">
                  <p className="font-bold">
                    {EVENT_LABEL[event.type]}
                    <span className="font-semibold text-muted-foreground"> by {event.actor?.name ?? "someone"}</span>
                  </p>
                  {fields.length ? <p className="text-xs text-muted-foreground">Changed {fields.join(", ")}</p> : null}
                  {reason ? <p className="text-xs text-muted-foreground">“{reason}”</p> : null}
                  <p className="text-xs text-subtle tabular-nums">{formatDateTime(event.createdAt)}</p>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </Card>
  )
}

function VoidDialog({ invoice, open, onOpenChange }: { invoice: Invoice; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [reason, setReason] = useState("")
  const voidInvoice = useVoidInvoice(invoice.id)
  const label = `${TYPE_LABEL[invoice.type].toLowerCase()} ${invoice.numberFormatted}`
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle>Void {label}?</DialogTitle>
        <DialogDescription>
          It stays in the register marked VOID, so number {invoice.numberFormatted} is never reused, and it no longer counts towards totals. This can't be undone.
        </DialogDescription>
        <Field label="Reason (optional)">
          <Textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} placeholder="e.g. Customer cancelled the order" />
        </Field>
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="outline">Keep it</Button>
          </DialogClose>
          <Button
            disabled={voidInvoice.isPending}
            onClick={() =>
              voidInvoice.mutate(reason.trim() || null, {
                onSuccess: () => {
                  toast.success(`${TYPE_LABEL[invoice.type]} ${invoice.numberFormatted} voided`)
                  onOpenChange(false)
                },
                onError: (error) => toast.error(errorMessage(error)),
              })
            }
          >
            <Ban aria-hidden="true" />
            {voidInvoice.isPending ? "Voiding…" : "Void it"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
