import { ChevronLeft, ChevronRight, Download, FilePlus2, Search, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, Skeleton } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatDate, monthRange, toDateOnly } from "@/lib/dates"
import { formatGHS } from "@/lib/money"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import pipelineSite from "@/assets/products/pipeline-site.jpg"
import { downloadInvoiceCsv } from "../api"
import { StatusBadge, TypeBadge } from "../components/Badges"
import { InvoiceRowMenu } from "../components/InvoiceRowMenu"
import { useInvoices } from "../hooks"
import type { InvoiceFilters, InvoiceSummary, InvoiceType } from "../types"

const PAGE_SIZE = 25
const TYPES: Array<{ value: InvoiceType | ""; label: string }> = [
  { value: "", label: "All" },
  { value: "INVOICE", label: "Invoices" },
  { value: "PROFORMA", label: "Pro formas" },
]

const PERIODS = {
  any: { label: "Any time", range: () => ({ from: "", to: "" }) },
  month: { label: "This month", range: () => monthRange(0) },
  last: { label: "Last month", range: () => monthRange(-1) },
  quarter: { label: "Last 3 months", range: () => ({ from: monthRange(-2).from, to: monthRange(0).to }) },
  year: { label: "This year", range: () => ({ from: `${new Date().getFullYear()}-01-01`, to: toDateOnly(new Date()) }) },
} as const
type Period = keyof typeof PERIODS

function readFilters(params: URLSearchParams): InvoiceFilters {
  const type = params.get("type")
  const status = params.get("status")
  return {
    search: params.get("search") ?? undefined,
    type: type === "INVOICE" || type === "PROFORMA" ? type : undefined,
    status: status === "PAID" || status === "UNPAID" || status === "VOID" ? status : undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  }
}

function titleFor(filters: InvoiceFilters) {
  if (filters.type === "INVOICE" && filters.status === "UNPAID") return "Awaiting payment"
  if (filters.type === "INVOICE") return "Invoices"
  if (filters.type === "PROFORMA") return "Pro formas"
  return "All documents"
}

export function HistoryPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const page = Math.max(1, Number(params.get("page")) || 1)
  const [searchText, setSearchText] = useState(filters.search ?? "")
  const [syncedSearch, setSyncedSearch] = useState(filters.search)
  const searchTimer = useRef<number | undefined>(undefined)
  const [exporting, setExporting] = useState(false)

  // A sidebar shortcut or Back can change the search under us: follow it, unless it's just
  // what the box already says (our own update, trimmed).
  if (filters.search !== syncedSearch) {
    setSyncedSearch(filters.search)
    if ((filters.search ?? "") !== searchText.trim()) setSearchText(filters.search ?? "")
  }

  const update = (changes: Record<string, string | undefined>, resetPage = true) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current)
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value)
          else next.delete(key)
        }
        if (resetPage) next.delete("page")
        return next
      },
      { replace: true },
    )

  // Typing searches as you go (debounced); the URL keeps the search so Back and links return to it.
  const search = (value: string) => {
    setSearchText(value)
    window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => update({ search: value.trim() || undefined }), 300)
  }
  useEffect(() => () => window.clearTimeout(searchTimer.current), [])

  useEffect(() => {
    document.title = `${titleFor(filters)} | Omensa Invoicing`
  }, [filters])

  const list = useInvoices({ ...filters, page, pageSize: PAGE_SIZE })
  const data = list.data
  const pageCount = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1
  const hasFilters = Boolean(filters.search || filters.status || filters.from || filters.to)
  const period = (Object.keys(PERIODS) as Period[]).find((key) => {
    const range = PERIODS[key].range()
    return range.from === (filters.from ?? "") && range.to === (filters.to ?? "")
  })

  const exportCsv = async () => {
    setExporting(true)
    try {
      await downloadInvoiceCsv(filters)
      toast.success("Register downloaded")
    } catch (error) {
      toast.error(errorMessage(error, "The register couldn't be downloaded."))
    } finally {
      setExporting(false)
    }
  }

  const newType = filters.type ?? "INVOICE"

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Records"
        title={titleFor(filters)}
        description="Search by invoice number, customer name or phone, or an item. Filter by type, status and date."
        actions={
          <>
            <Button variant="outline" onClick={() => void exportCsv()} disabled={exporting}>
              <Download aria-hidden="true" />
              {exporting ? "Preparing…" : "Export CSV"}
            </Button>
            <Button asChild>
              <Link to={`${APP_ROUTES.newInvoice}?type=${newType}`}>
                <FilePlus2 aria-hidden="true" />
                New {newType === "PROFORMA" ? "pro forma" : "invoice"}
              </Link>
            </Button>
          </>
        }
      />

      <Card className="grid gap-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Document type" className="inline-flex rounded-xl border border-border bg-muted p-1">
            {TYPES.map((type) => {
              const active = (filters.type ?? "") === type.value
              return (
                <button
                  key={type.label}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ type: type.value || undefined })}
                  className={cn(
                    "h-8 rounded-lg px-3.5 text-[13px] font-bold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/30",
                    active ? "bg-card text-brand-text shadow-card" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {type.label}
                </button>
              )
            })}
          </div>
          <label className="relative min-w-[220px] flex-1">
            <span className="sr-only">Search the register</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
            <Input type="search" value={searchText} onChange={(event) => search(event.target.value)} placeholder="Number, customer, phone or item…" className="pl-9" />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(4,minmax(0,1fr))_auto] md:items-end">
          <Field label="Status">
            <Select value={filters.status ?? "ANY"} onValueChange={(value) => update({ status: value === "ANY" ? undefined : value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ANY">Any status</SelectItem>
                <SelectItem value="UNPAID">Unpaid</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="VOID">Void</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Period">
            <Select
              value={period ?? "custom"}
              onValueChange={(value) => {
                if (value === "custom") return
                const range = PERIODS[value as Period].range()
                update({ from: range.from || undefined, to: range.to || undefined })
              }}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PERIODS) as Period[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {PERIODS[key].label}
                  </SelectItem>
                ))}
                {period ? null : <SelectItem value="custom">Custom dates</SelectItem>}
              </SelectContent>
            </Select>
          </Field>
          <Field label="From">
            <Input type="date" value={filters.from ?? ""} max={filters.to} onChange={(event) => update({ from: event.target.value || undefined })} />
          </Field>
          <Field label="To">
            <Input type="date" value={filters.to ?? ""} min={filters.from} onChange={(event) => update({ to: event.target.value || undefined })} />
          </Field>
          <Button
            variant="ghost"
            className="col-span-2 justify-self-start md:col-span-1"
            disabled={!hasFilters}
            onClick={() => {
              window.clearTimeout(searchTimer.current)
              setSearchText("")
              update({ search: undefined, status: undefined, from: undefined, to: undefined })
            }}
          >
            <X aria-hidden="true" />
            Clear filters
          </Button>
        </div>
      </Card>

      <SummaryStrip total={data?.total} summary={data?.summary} loading={!data} />

      {list.isError && !data ? (
        <ErrorPanel error={list.error} onRetry={() => void list.refetch()} />
      ) : !data ? (
        <TableSkeleton />
      ) : data.data.length === 0 ? (
        <EmptyState filtered={hasFilters || Boolean(filters.type)} newType={newType} />
      ) : (
        <Card className={cn("overflow-hidden transition-opacity", list.isFetching && list.isPlaceholderData && "opacity-60")}>
          <table className="w-full border-collapse text-sm max-md:hidden">
            <caption className="sr-only">{titleFor(filters)}, newest number first</caption>
            <thead>
              <tr className="border-b border-border bg-muted text-left text-[11px] font-extrabold uppercase tracking-[0.08em] text-subtle">
                <th scope="col" className="px-5 py-3">No.</th>
                <th scope="col" className="px-3 py-3">Date</th>
                <th scope="col" className="px-3 py-3">Billed to</th>
                <th scope="col" className="px-3 py-3">Type</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-3 py-3 text-right">Total</th>
                <th scope="col" className="w-14 px-3 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((invoice) => (
                <tr
                  key={invoice.id}
                  onClick={() => navigate(APP_ROUTES.invoice(invoice.id))}
                  className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/70"
                >
                  <td className="px-5 py-3.5">
                    <Link to={APP_ROUTES.invoice(invoice.id)} onClick={(event) => event.stopPropagation()} className="font-extrabold tabular-nums outline-none hover:text-brand-text focus-visible:underline">
                      {invoice.numberFormatted}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 tabular-nums text-muted-foreground">{formatDate(invoice.issueDate)}</td>
                  <td className="max-w-[320px] px-3 py-3.5">
                    <span className="block truncate font-bold">{invoice.billTo.name}</span>
                    <span className="block truncate text-xs text-subtle">
                      {invoice.itemCount} item{invoice.itemCount === 1 ? "" : "s"}
                      {invoice.billTo.phone ? ` · ${invoice.billTo.phone}` : ""}
                      {invoice.preparedByName ? ` · by ${invoice.preparedByName}` : ""}
                    </span>
                  </td>
                  <td className="px-3 py-3.5"><TypeBadge type={invoice.type} /></td>
                  <td className="px-3 py-3.5"><StatusBadge status={invoice.status} /></td>
                  <td className={cn("whitespace-nowrap px-3 py-3.5 text-right font-extrabold tabular-nums", invoice.status === "VOID" && "text-subtle line-through")}>{formatGHS(invoice.totalPesewas)}</td>
                  <td className="px-3 py-3.5 text-right"><InvoiceRowMenu invoice={invoice} /></td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-border md:hidden">
            {data.data.map((invoice) => <MobileRow key={invoice.id} invoice={invoice} />)}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-3 text-sm">
            <span className="text-muted-foreground tabular-nums">
              {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, data.total)} of {data.total}
            </span>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) }, false)}>
                <ChevronLeft aria-hidden="true" /> Previous
              </Button>
              <span className="px-1 text-xs font-semibold text-subtle tabular-nums">Page {page} of {pageCount}</span>
              <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => update({ page: String(page + 1) }, false)}>
                Next <ChevronRight aria-hidden="true" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  )
}

function SummaryStrip({ total, summary, loading }: { total?: number; summary?: { totalPesewas: number; paidPesewas: number; unpaidPesewas: number }; loading: boolean }) {
  const cells = [
    { label: "Documents", value: total === undefined ? "" : String(total), tone: "" },
    { label: "Total value", value: summary ? formatGHS(summary.totalPesewas) : "", tone: "" },
    { label: "Paid", value: summary ? formatGHS(summary.paidPesewas) : "", tone: "text-success" },
    { label: "Unpaid", value: summary ? formatGHS(summary.unpaidPesewas) : "", tone: "text-brand-text" },
  ]
  return (
    <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4" style={{ gap: 1 }}>
      {cells.map((cell) => (
        <div key={cell.label} className="bg-card px-5 py-4">
          <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-subtle">{cell.label}</dt>
          <dd className={cn("mt-1 text-lg font-extrabold tabular-nums", cell.tone)}>{loading ? <Skeleton className="h-6 w-28" /> : cell.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function MobileRow({ invoice }: { invoice: InvoiceSummary }) {
  return (
    <li className="flex items-start gap-3 px-4 py-3.5">
      <Link to={APP_ROUTES.invoice(invoice.id)} className="min-w-0 flex-1 outline-none focus-visible:underline">
        <span className="flex items-center gap-2">
          <span className="font-extrabold tabular-nums">{invoice.numberFormatted}</span>
          <TypeBadge type={invoice.type} />
        </span>
        <span className="mt-1 block truncate font-bold">{invoice.billTo.name}</span>
        <span className="mt-0.5 block text-xs text-subtle">{formatDate(invoice.issueDate)} · {invoice.itemCount} item{invoice.itemCount === 1 ? "" : "s"}</span>
      </Link>
      <div className="flex flex-col items-end gap-1.5">
        <span className={cn("font-extrabold tabular-nums", invoice.status === "VOID" && "text-subtle line-through")}>{formatGHS(invoice.totalPesewas)}</span>
        <StatusBadge status={invoice.status} />
      </div>
      <InvoiceRowMenu invoice={invoice} />
    </li>
  )
}

function TableSkeleton() {
  return (
    <Card className="grid gap-0 overflow-hidden" aria-busy="true" aria-label="Loading documents">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </Card>
  )
}

function EmptyState({ filtered, newType }: { filtered: boolean; newType: InvoiceType }) {
  return (
    <Card className="grid items-center overflow-hidden md:grid-cols-[1fr_260px]">
      <div className="p-8">
        <h2 className="text-lg font-extrabold">{filtered ? "Nothing matches these filters" : "No documents yet"}</h2>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
          {filtered ? "Try a shorter search, another status, or a wider period." : "Invoices and pro formas you save appear here, newest number first."}
        </p>
        {filtered ? null : (
          <Button asChild className="mt-5">
            <Link to={`${APP_ROUTES.newInvoice}?type=${newType}`}>
              <FilePlus2 aria-hidden="true" /> Create the first one
            </Link>
          </Button>
        )}
      </div>
      <img src={pipelineSite} alt="" className="h-full max-h-56 w-full object-cover max-md:hidden" />
    </Card>
  )
}

