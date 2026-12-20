import { ChevronLeft, ChevronRight, HandCoins, Search, X } from "lucide-react"
import { useEffect, useMemo, useRef, useState } from "react"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, Skeleton } from "@/components/ui/card"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatDate } from "@/lib/dates"
import { formatGHS } from "@/lib/money"
import { PERIOD_KEYS, PERIODS, periodOf, type Period } from "@/lib/periods"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import { ReceiptStatusBadge } from "../components/ReceiptStatusBadge"
import { useReceipts } from "../hooks"
import { METHOD_LABEL, METHODS, paymentFor } from "../lib"
import type { PaymentMethod, ReceiptListQuery, ReceiptSummary } from "../types"

const PAGE_SIZE = 25

function readFilters(params: URLSearchParams): ReceiptListQuery {
  const method = params.get("method")
  const status = params.get("status")
  return {
    search: params.get("search") ?? undefined,
    method: METHODS.includes(method as PaymentMethod) ? (method as PaymentMethod) : undefined,
    status: status === "ISSUED" || status === "VOID" ? status : undefined,
    from: params.get("from") ?? undefined,
    to: params.get("to") ?? undefined,
  }
}

export function ReceiptsPage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const filters = useMemo(() => readFilters(params), [params])
  const page = Math.max(1, Number(params.get("page")) || 1)
  const [searchText, setSearchText] = useState(filters.search ?? "")
  const [syncedSearch, setSyncedSearch] = useState(filters.search)
  const searchTimer = useRef<number | undefined>(undefined)

  // Follow a search changed by a link or Back, unless it's just what the box already says.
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

  const search = (value: string) => {
    setSearchText(value)
    window.clearTimeout(searchTimer.current)
    searchTimer.current = window.setTimeout(() => update({ search: value.trim() || undefined }), 300)
  }
  useEffect(() => () => window.clearTimeout(searchTimer.current), [])
  useEffect(() => {
    document.title = "Receipts | Omensa Invoicing"
  }, [])

  const list = useReceipts({ ...filters, page, pageSize: PAGE_SIZE })
  const data = list.data
  const pageCount = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1
  const hasFilters = Boolean(filters.search || filters.method || filters.status || filters.from || filters.to)
  const period = periodOf(filters.from, filters.to)

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Records"
        title="Official receipts"
        description="Money received against invoices. Search by receipt or invoice number, who paid, or a cheque or transaction reference. To issue one, open an invoice and record a payment."
        actions={
          <Button variant="outline" asChild>
            <Link to={`${APP_ROUTES.history}?type=INVOICE&status=UNPAID`}>
              <HandCoins aria-hidden="true" /> Invoices awaiting payment
            </Link>
          </Button>
        }
      />

      <Card className="grid gap-4 p-4 sm:p-5">
        <label className="relative">
          <span className="sr-only">Search receipts</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
          <Input type="search" value={searchText} onChange={(event) => search(event.target.value)} placeholder="Receipt or invoice number, customer, reference…" className="pl-9" />
        </label>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-[repeat(5,minmax(0,1fr))_auto] md:items-end">
          <Field label="Paid by">
            <Select value={filters.method ?? "ANY"} onValueChange={(value) => update({ method: value === "ANY" ? undefined : value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ANY">Any method</SelectItem>
                {METHODS.map((method) => (
                  <SelectItem key={method} value={method}>
                    {METHOD_LABEL[method]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field label="Status">
            <Select value={filters.status ?? "ANY"} onValueChange={(value) => update({ status: value === "ANY" ? undefined : value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ANY">Any status</SelectItem>
                <SelectItem value="ISSUED">Issued</SelectItem>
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
                {PERIOD_KEYS.map((key) => (
                  <SelectItem key={key} value={key}>
                    {PERIODS[key].label}
                  </SelectItem>
                ))}
                {period ? null : <SelectItem value="custom">Custom dates</SelectItem>}
              </SelectContent>
            </Select>
          </Field>
          <Field label="From" className="max-[419px]:col-span-2">
            <Input type="date" value={filters.from ?? ""} max={filters.to} onChange={(event) => update({ from: event.target.value || undefined })} />
          </Field>
          <Field label="To" className="max-[419px]:col-span-2">
            <Input type="date" value={filters.to ?? ""} min={filters.from} onChange={(event) => update({ to: event.target.value || undefined })} />
          </Field>
          <Button
            variant="ghost"
            className="col-span-2 justify-self-start md:col-span-1"
            disabled={!hasFilters}
            onClick={() => {
              window.clearTimeout(searchTimer.current)
              setSearchText("")
              update({ search: undefined, method: undefined, status: undefined, from: undefined, to: undefined })
            }}
          >
            <X aria-hidden="true" /> Clear
          </Button>
        </div>
      </Card>

      <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-border" style={{ gap: 1 }}>
        <div className="bg-card px-5 py-4">
          <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-subtle">Receipts</dt>
          <dd className="mt-1 text-lg font-extrabold tabular-nums">{data ? data.total : <Skeleton className="h-6 w-16" />}</dd>
        </div>
        <div className="bg-card px-5 py-4">
          <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-subtle">Total received</dt>
          <dd className="mt-1 text-lg font-extrabold tabular-nums text-success">{data ? formatGHS(data.summary.receivedPesewas) : <Skeleton className="h-6 w-28" />}</dd>
        </div>
      </dl>

      {list.isError && !data ? (
        <ErrorPanel error={list.error} onRetry={() => void list.refetch()} />
      ) : !data ? (
        <Card className="grid gap-0" aria-busy="true" aria-label="Loading receipts">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </Card>
      ) : data.data.length === 0 ? (
        <Card className="px-6 py-12 text-center">
          <h2 className="text-lg font-extrabold">{hasFilters ? "No receipts match these filters" : "No receipts yet"}</h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-muted-foreground">
            {hasFilters ? "Try a shorter search or a wider period." : "Open an unpaid invoice and choose “Record payment” to issue the first official receipt."}
          </p>
        </Card>
      ) : (
        <Card className={cn("overflow-hidden transition-opacity", list.isFetching && list.isPlaceholderData && "opacity-60")}>
          <table className="w-full border-collapse text-sm max-md:hidden">
            <caption className="sr-only">Official receipts, newest number first</caption>
            <thead>
              <tr className="border-b border-border bg-muted text-left text-[11px] font-extrabold uppercase tracking-[0.08em] text-subtle">
                <th scope="col" className="px-5 py-3">No.</th>
                <th scope="col" className="px-3 py-3">Received</th>
                <th scope="col" className="px-3 py-3">From</th>
                <th scope="col" className="px-3 py-3">For invoice</th>
                <th scope="col" className="px-3 py-3">Paid by</th>
                <th scope="col" className="px-3 py-3">Status</th>
                <th scope="col" className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {data.data.map((receipt) => (
                <tr key={receipt.id} onClick={() => navigate(APP_ROUTES.receipt(receipt.id))} className="cursor-pointer border-b border-border last:border-0 hover:bg-muted/70">
                  <td className="px-5 py-3.5">
                    <Link to={APP_ROUTES.receipt(receipt.id)} onClick={(event) => event.stopPropagation()} className="font-extrabold tabular-nums outline-none hover:text-brand-text focus-visible:underline">
                      {receipt.numberFormatted}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 tabular-nums text-muted-foreground">{formatDate(receipt.receivedOn)}</td>
                  <td className="max-w-[260px] px-3 py-3.5">
                    <span className="block truncate font-bold">{receipt.receivedFrom.name}</span>
                    {receipt.receivedByName ? <span className="block truncate text-xs text-subtle">by {receipt.receivedByName}</span> : null}
                  </td>
                  <td className="px-3 py-3.5">
                    <Link to={APP_ROUTES.invoice(receipt.invoice.id)} onClick={(event) => event.stopPropagation()} className="font-bold tabular-nums hover:text-brand-text">
                      {receipt.invoice.numberFormatted}
                    </Link>
                    <span className="block text-xs text-subtle">{paymentFor(receipt)}</span>
                  </td>
                  <td className="px-3 py-3.5">
                    {METHOD_LABEL[receipt.method]}
                    {receipt.reference ? <span className="block max-w-[160px] truncate text-xs text-subtle">{receipt.reference}</span> : null}
                  </td>
                  <td className="px-3 py-3.5"><ReceiptStatusBadge status={receipt.status} /></td>
                  <td className={cn("whitespace-nowrap px-5 py-3.5 text-right font-extrabold tabular-nums", receipt.status === "VOID" && "text-subtle line-through")}>{formatGHS(receipt.amountPesewas)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <ul className="divide-y divide-border md:hidden">
            {data.data.map((receipt) => <MobileRow key={receipt.id} receipt={receipt} />)}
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

function MobileRow({ receipt }: { receipt: ReceiptSummary }) {
  return (
    <li>
      <Link to={APP_ROUTES.receipt(receipt.id)} className="flex items-start gap-3 px-4 py-3.5 outline-none focus-visible:bg-muted">
        <span className="min-w-0 flex-1">
          <span className="font-extrabold tabular-nums">{receipt.numberFormatted}</span>
          <span className="mt-1 block truncate font-bold">{receipt.receivedFrom.name}</span>
          <span className="mt-0.5 block text-xs text-subtle">
            {formatDate(receipt.receivedOn)} · {METHOD_LABEL[receipt.method]} · invoice {receipt.invoice.numberFormatted}
          </span>
        </span>
        <span className="flex flex-col items-end gap-1.5">
          <span className={cn("font-extrabold tabular-nums", receipt.status === "VOID" && "text-subtle line-through")}>{formatGHS(receipt.amountPesewas)}</span>
          <ReceiptStatusBadge status={receipt.status} />
        </span>
      </Link>
    </li>
  )
}
