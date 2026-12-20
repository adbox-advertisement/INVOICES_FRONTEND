import { useQueries } from "@tanstack/react-query"
import { ArrowRight, FilePlus2, FileText, Search } from "lucide-react"
import { useEffect, useState, type FormEvent, type ReactNode } from "react"
import { Link, useNavigate } from "react-router-dom"
import { OmensaMark } from "@/components/brand/OmensaLogo"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { Button } from "@/components/ui/button"
import { Card, Skeleton } from "@/components/ui/card"
import { useCurrentUser } from "@/features/auth"
import { invoiceKeys, InvoiceRowMenu, listInvoices, StatusBadge, TypeBadge, useInvoices, useNextNumber, type InvoiceSummary } from "@/features/invoices"
import { formatDate, greeting, monthLabel, monthRange, parseDateOnly } from "@/lib/dates"
import { formatGHS, formatGHSCompact } from "@/lib/money"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import pipelineSite from "@/assets/products/pipeline-site.jpg"
import { MonthlyChart, type MonthPoint } from "../components/MonthlyChart"
import { ProductRange } from "../components/ProductRange"

const MONTHS = 6
const LONG_MONTH = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" })

export function DashboardPage() {
  const user = useCurrentUser()
  const nextNumber = useNextNumber()
  // Pro formas are quotes, not money owed: the money tiles count invoices only.
  const invoices = useInvoices({ type: "INVOICE", pageSize: 1 })
  const awaiting = useInvoices({ type: "INVOICE", status: "UNPAID", pageSize: 5 })
  const openProformas = useInvoices({ type: "PROFORMA", status: "UNPAID", pageSize: 1 })
  const recent = useInvoices({ pageSize: 8 })

  const ranges = Array.from({ length: MONTHS }, (_, i) => monthRange(i - (MONTHS - 1)))
  const months = useQueries({
    queries: ranges.map((range) => {
      const query = { type: "INVOICE" as const, from: range.from, to: range.to, pageSize: 1 }
      return { queryKey: invoiceKeys.list(query), queryFn: ({ signal }: { signal: AbortSignal }) => listInvoices(query, signal) }
    }),
  })
  const monthsReady = months.every((month) => month.data)
  const points: MonthPoint[] = ranges.map((range, i) => ({
    label: monthLabel(range.start),
    longLabel: LONG_MONTH.format(range.start),
    paidPesewas: months[i].data?.summary.paidPesewas ?? 0,
    unpaidPesewas: months[i].data?.summary.unpaidPesewas ?? 0,
    count: months[i].data?.total ?? 0,
  }))
  const thisMonth = months[MONTHS - 1].data
  const lastMonth = months[MONTHS - 2].data

  useEffect(() => {
    document.title = "Dashboard | Omensa Invoicing"
  }, [])

  const firstName = user.data?.name.split(/\s+/)[0]
  const anyError = [invoices, awaiting, openProformas, recent].find((query) => query.isError)

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Hero name={firstName} nextNumber={nextNumber.data?.numberFormatted} />

      {anyError ? <ErrorPanel error={anyError.error} onRetry={() => void anyError.refetch()} /> : null}

      <section aria-label="At a glance" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Invoiced this month"
          value={thisMonth ? formatGHSCompact(thisMonth.summary.totalPesewas) : undefined}
          detail={thisMonth ? <>{thisMonth.total} invoice{thisMonth.total === 1 ? "" : "s"}{lastMonth ? <> · <Change now={thisMonth.summary.totalPesewas} before={lastMonth.summary.totalPesewas} /></> : null}</> : undefined}
          to={`${APP_ROUTES.history}?type=INVOICE&from=${ranges[MONTHS - 1].from}&to=${ranges[MONTHS - 1].to}`}
          accent
        />
        <StatTile
          label="Outstanding"
          value={invoices.data ? formatGHSCompact(invoices.data.summary.outstandingPesewas ?? invoices.data.summary.unpaidPesewas) : undefined}
          detail={awaiting.data ? `${awaiting.data.total} unpaid invoice${awaiting.data.total === 1 ? "" : "s"}` : undefined}
          to={`${APP_ROUTES.history}?type=INVOICE&status=UNPAID`}
        />
        <StatTile
          label="Collected"
          value={invoices.data ? formatGHSCompact(invoices.data.summary.paidPesewas) : undefined}
          detail={thisMonth ? `${formatGHSCompact(thisMonth.summary.paidPesewas)} this month` : undefined}
          to={`${APP_ROUTES.history}?type=INVOICE&status=PAID`}
        />
        <StatTile
          label="Open pro formas"
          value={openProformas.data ? String(openProformas.data.total) : undefined}
          detail={openProformas.data ? `${formatGHSCompact(openProformas.data.summary.unpaidPesewas)} quoted` : undefined}
          to={`${APP_ROUTES.history}?type=PROFORMA&status=UNPAID`}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold">Invoiced per month</h2>
              <p className="text-xs text-muted-foreground">Invoices only, void ones left out · last {MONTHS} months</p>
            </div>
          </div>
          {monthsReady ? <MonthlyChart points={points} /> : <Skeleton className="h-[290px] w-full" />}
        </Card>

        <Card className="flex flex-col p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold">Awaiting payment</h2>
              <p className="text-xs text-muted-foreground">Unpaid invoices, newest first</p>
            </div>
            <Link to={`${APP_ROUTES.history}?type=INVOICE&status=UNPAID`} className="-my-2 inline-flex min-h-10 items-center text-xs font-bold text-brand-text hover:underline">
              View all
            </Link>
          </div>
          {!awaiting.data ? (
            <ListSkeleton rows={4} />
          ) : awaiting.data.data.length === 0 ? (
            <p className="flex flex-1 items-center justify-center rounded-xl bg-success-soft px-4 py-8 text-center text-sm font-bold text-success">Every invoice is paid. Nice work.</p>
          ) : (
            <ul className="grid gap-1">
              {awaiting.data.data.map((invoice) => (
                <li key={invoice.id}>
                  <Link to={APP_ROUTES.invoice(invoice.id)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/30">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-[11px] font-black text-warning tabular-nums">{daysAgo(invoice.issueDate)}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold">{invoice.billTo.name}</span>
                      <span className="block text-xs text-subtle tabular-nums">No. {invoice.numberFormatted} · {formatDate(invoice.issueDate)}</span>
                    </span>
                    <span className="text-sm font-extrabold tabular-nums">{formatGHS(invoice.totalPesewas)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {awaiting.data?.data.length ? <p className="mt-auto pt-3 text-[11px] text-subtle">The badge shows days since the invoice date.</p> : null}
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-baseline justify-between gap-2 px-5 pb-3 pt-5 sm:px-6">
          <div>
            <h2 className="text-base font-extrabold">Recent documents</h2>
            <p className="text-xs text-muted-foreground">Invoices and pro formas, newest number first</p>
          </div>
          <Link to={APP_ROUTES.history} className="-my-2 inline-flex min-h-10 items-center gap-1 text-xs font-bold text-brand-text hover:underline">
            Open register <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
        {!recent.data ? (
          <div className="px-5 pb-5 sm:px-6"><ListSkeleton rows={5} /></div>
        ) : recent.data.data.length === 0 ? (
          <div className="px-5 pb-6 sm:px-6">
            <p className="rounded-xl bg-muted px-4 py-8 text-center text-sm text-muted-foreground">Nothing yet. Your first invoice will show up here.</p>
          </div>
        ) : (
          <RecentList invoices={recent.data.data} />
        )}
      </Card>

      <section aria-labelledby="range-title" className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="range-title" className="text-base font-extrabold">Our range</h2>
            <p className="text-xs text-muted-foreground">Domestic and industrial plumbing supplies · pick one to find the documents that sold it</p>
          </div>
          <p className="text-xs font-extrabold tracking-[0.12em]">
            PVC <span className="text-brand-text">|</span> PPR <span className="text-brand-text">|</span> HDPE <span className="text-brand-text">|</span> STEEL
          </p>
        </div>
        <ProductRange />
      </section>
    </div>
  )
}

function Hero({ name, nextNumber }: { name?: string; nextNumber?: string }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState("")
  const find = (event: FormEvent) => {
    event.preventDefault()
    navigate(query.trim() ? `${APP_ROUTES.history}?search=${encodeURIComponent(query.trim())}` : APP_ROUTES.history)
  }
  return (
    <section className="relative isolate overflow-hidden rounded-[22px] bg-[linear-gradient(120deg,#8f0707_0%,#c10b0b_45%,#d8262e_100%)] text-white">
      <div aria-hidden="true" className="absolute inset-y-0 right-0 -z-10 hidden w-[46%] md:block">
        <img src={pipelineSite} alt="" className="size-full object-cover" />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#c10b0b_0%,rgb(193_11_11/0.7)_30%,rgb(193_11_11/0.08)_100%)]" />
      </div>
      <OmensaMark barsColor="rgb(255 255 255 / 0.08)" className="absolute -bottom-16 -left-10 -z-10 h-72 w-auto" />
      <div className="grid gap-6 px-6 py-7 sm:px-8 sm:py-9 md:max-w-[62%]">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-white/70">Omensa Limited · Invoicing</p>
          <h1 className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight sm:text-[32px]">
            {greeting()}
            {name ? `, ${name}` : ""}.
          </h1>
          <p className="mt-1.5 max-w-lg text-sm text-white/80">Raise an invoice or pro forma, or look one up by number, customer or item.</p>
        </div>
        <form onSubmit={find} role="search" className="flex max-w-lg gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Find a document</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8a8680]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="e.g. 0001534, Ghana Water Company Limited, gasket"
              className="h-11 w-full rounded-xl border-0 bg-white pl-10 pr-3 text-sm font-semibold text-[#1a1a18] outline-none placeholder:font-medium placeholder:text-[#8a8680] focus-visible:ring-3 focus-visible:ring-white/50"
            />
          </label>
          <Button type="submit" variant="ink" size="lg" className="h-11">
            Find
          </Button>
        </form>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button asChild size="lg" className="h-11 bg-white text-[#1a1a18] hover:bg-white/90">
            <Link to={`${APP_ROUTES.newInvoice}?type=INVOICE`}>
              <FilePlus2 aria-hidden="true" className="text-brand" /> New invoice
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-11 border-white/40 bg-transparent text-white hover:bg-white/10">
            <Link to={`${APP_ROUTES.newInvoice}?type=PROFORMA`}>
              <FileText aria-hidden="true" /> New pro forma
            </Link>
          </Button>
          {nextNumber ? (
            <span className="rounded-full bg-black/20 px-3 py-1.5 text-xs font-bold tabular-nums text-white/90">Next No. {nextNumber}</span>
          ) : null}
        </div>
      </div>
    </section>
  )
}

function StatTile({ label, value, detail, to, accent = false }: { label: string; value?: string; detail?: ReactNode; to: string; accent?: boolean }) {
  return (
    <Link
      to={to}
      className={cn(
        "group relative flex flex-col gap-1 overflow-hidden rounded-2xl border border-border bg-card p-5 outline-none transition-shadow hover:shadow-card focus-visible:ring-3 focus-visible:ring-ring/30",
        accent && "border-ink bg-ink text-white dark:border-border dark:bg-card",
      )}
    >
      <span className={cn("text-[11px] font-extrabold uppercase tracking-[0.1em]", accent ? "text-white/60 dark:text-subtle" : "text-subtle")}>{label}</span>
      <span className="text-[26px] font-black tabular-nums tracking-tight">{value ?? <Skeleton className={cn("my-1.5 h-7 w-32", accent && "bg-white/10")} />}</span>
      <span className={cn("text-xs font-semibold", accent ? "text-white/70 dark:text-muted-foreground" : "text-muted-foreground")}>{detail ?? " "}</span>
      <ArrowRight aria-hidden="true" className={cn("absolute right-4 top-5 size-4 transition-transform group-hover:translate-x-0.5", accent ? "text-brand-bright" : "text-subtle")} />
    </Link>
  )
}

function Change({ now, before }: { now: number; before: number }) {
  if (!before) return <>first month on record</>
  const change = Math.round(((now - before) / before) * 100)
  return <>{change === 0 ? "same as" : `${change > 0 ? "▲" : "▼"} ${Math.abs(change)}% vs`} last month</>
}

function daysAgo(date: string) {
  const days = Math.max(0, Math.floor((Date.now() - parseDateOnly(date).getTime()) / 86_400_000))
  return days > 99 ? "99+" : `${days}d`
}

function RecentList({ invoices }: { invoices: InvoiceSummary[] }) {
  return (
    <ul className="divide-y divide-border border-t border-border">
      {invoices.map((invoice) => (
        <li key={invoice.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/60 sm:px-6">
          <Link to={APP_ROUTES.invoice(invoice.id)} className="grid min-w-0 flex-1 grid-cols-[88px_minmax(0,1fr)] items-center gap-x-4 gap-y-0.5 outline-none focus-visible:underline sm:grid-cols-[88px_minmax(0,1fr)_110px_96px_88px]">
            <span className="font-extrabold tabular-nums">{invoice.numberFormatted}</span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold">{invoice.billTo.name}</span>
              <span className="block truncate text-xs text-subtle sm:hidden">{formatDate(invoice.issueDate)}</span>
            </span>
            <span className="text-sm tabular-nums text-muted-foreground max-sm:hidden">{formatDate(invoice.issueDate)}</span>
            <span className="max-sm:hidden"><TypeBadge type={invoice.type} /></span>
            <span className="max-sm:hidden"><StatusBadge status={invoice.status} /></span>
          </Link>
          <span className={cn("whitespace-nowrap text-right text-sm font-extrabold tabular-nums", invoice.status === "VOID" && "text-subtle line-through")}>{formatGHS(invoice.totalPesewas)}</span>
          <InvoiceRowMenu invoice={invoice} />
        </li>
      ))}
    </ul>
  )
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="grid gap-3" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}
