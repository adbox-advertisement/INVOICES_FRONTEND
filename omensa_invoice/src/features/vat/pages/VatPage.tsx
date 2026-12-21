import { ChevronLeft, ChevronRight, Download, Landmark } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card, Skeleton } from "@/components/ui/card"
import { formatDate, today } from "@/lib/dates"
import { formatCedis, formatGHS } from "@/lib/money"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import { downloadVatCsv } from "../api"
import { useVatMonth, useVatYear } from "../hooks"
import type { VatMonthSummary, VatYear } from "../types"

const FIRST_YEAR = 2020
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** "December 2026" -> "December". */
const monthName = (label: string) => label.split(" ")[0]

const headCell = "px-3 py-3 text-right"

/**
 * /vat: GETFund, NHIL and VAT charged each month, to file and pay GRA by the last working day of
 * the month after. Invoices count in the month they're dated, paid or not; pro formas and void
 * invoices don't count.
 */
export function VatPage() {
  const [params, setParams] = useSearchParams()
  const todayValue = today()
  const thisYear = Number(todayValue.slice(0, 4))
  const asked = Number(params.get("year"))
  const year = Number.isInteger(asked) && asked >= FIRST_YEAR && asked <= thisYear ? asked : thisYear
  const report = useVatYear(year)
  const data = report.data
  const current = data?.year === year ? data : undefined

  const thisMonth = todayValue.slice(0, 7)
  // The return to file now: last month's, until its due date passes.
  const due = current?.months.find((month) => month.month < thisMonth && month.dueBy >= todayValue)
  const askedMonth = params.get("month")
  const selected = askedMonth && MONTH.test(askedMonth) && askedMonth.startsWith(`${year}-`) ? askedMonth : (due?.month ?? current?.months.at(-1)?.month ?? null)

  const go = (changes: { year?: number; month?: string }) =>
    setParams(
      (now) => {
        const next = new URLSearchParams(now)
        if (changes.year !== undefined) {
          if (changes.year === thisYear) next.delete("year")
          else next.set("year", String(changes.year))
          next.delete("month")
        }
        if (changes.month) next.set("month", changes.month)
        return next
      },
      { replace: true },
    )

  useEffect(() => {
    document.title = "VAT returns | Omensa Invoicing"
  }, [])

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Reports"
        title="VAT returns"
        description="GETFund, NHIL and VAT charged on invoices, by the month they're dated, paid or not. Each month is due to GRA by the last working day of the next. Pro formas and void invoices don't count."
        actions={
          <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
            <Button variant="ghost" size="icon-sm" aria-label="Previous year" disabled={year <= FIRST_YEAR} onClick={() => go({ year: year - 1 })}>
              <ChevronLeft aria-hidden="true" />
            </Button>
            <span className="min-w-14 text-center text-sm font-extrabold tabular-nums" aria-live="polite">
              {year}
            </span>
            <Button variant="ghost" size="icon-sm" aria-label="Next year" disabled={year >= thisYear} onClick={() => go({ year: year + 1 })}>
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        }
      />

      {due ? (
        <Card className="flex flex-wrap items-center gap-4 border-brand/25 bg-brand-soft p-5">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-card text-brand-text" aria-hidden="true">
            <Landmark className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-text">Due by {formatDate(due.dueBy)}</p>
            <p className="mt-0.5 text-lg font-extrabold">
              {due.totalTaxPesewas ? `${formatGHS(due.totalTaxPesewas)} for ${due.label}` : `No VAT charged in ${due.label}`}
            </p>
            {due.totalTaxPesewas ? (
              <p className="text-sm text-muted-foreground tabular-nums">
                {due.taxes.map((tax) => `${tax.name} ${formatCedis(tax.amountPesewas)}`).join(" · ")}, on {due.invoiceCount} invoice{due.invoiceCount === 1 ? "" : "s"}
              </p>
            ) : null}
          </div>
          {selected !== due.month ? (
            <Button variant="outline" onClick={() => go({ month: due.month })}>
              See its invoices
            </Button>
          ) : null}
        </Card>
      ) : null}

      {report.isError && !data ? (
        <ErrorPanel error={report.error} onRetry={() => void report.refetch()} />
      ) : !data ? (
        <Card className="grid gap-0" aria-busy="true" aria-label="Loading VAT">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-0">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 flex-1" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </Card>
      ) : (
        <YearTable data={data} selected={selected} thisMonth={thisMonth} dimmed={report.isPlaceholderData} onSelect={(month) => go({ month })} />
      )}

      {selected ? <MonthDetail key={selected} month={selected} /> : null}
    </div>
  )
}

function YearTable({ data, selected, thisMonth, dimmed, onSelect }: { data: VatYear; selected: string | null; thisMonth: string; dimmed: boolean; onSelect: (month: string) => void }) {
  const soFar = (month: VatMonthSummary) => (month.month === thisMonth ? <span className="block text-xs font-semibold text-subtle">so far</span> : null)
  return (
    <Card className={cn("overflow-hidden transition-opacity", dimmed && "opacity-60")}>
      <div className="overflow-x-auto max-md:hidden">
        <table className="w-full border-collapse text-sm tabular-nums">
          <caption className="sr-only">VAT charged each month of {data.year}. Choose a month to see its invoices.</caption>
          <thead>
            <tr className="border-b border-border bg-muted text-left text-[11px] font-extrabold uppercase tracking-[0.08em] text-subtle">
              <th scope="col" className="px-5 py-3">Month</th>
              <th scope="col" className={headCell}>Invoices</th>
              <th scope="col" className={headCell}>Value excl. tax</th>
              {data.taxes.map((tax) => (
                <th key={tax.code} scope="col" className={headCell}>
                  {tax.name}
                </th>
              ))}
              <th scope="col" className={headCell}>To pay GRA</th>
              <th scope="col" className="px-5 py-3">Due by</th>
            </tr>
          </thead>
          <tbody>
            {data.months.map((month) => {
              const active = month.month === selected
              return (
                <tr
                  key={month.month}
                  onClick={() => onSelect(month.month)}
                  className={cn("cursor-pointer border-b border-border last:border-0", active ? "bg-brand-soft/70" : "hover:bg-muted/70", !month.invoiceCount && "text-subtle")}
                >
                  <th scope="row" className="px-5 py-3 text-left">
                    <button type="button" aria-current={active || undefined} className={cn("font-extrabold outline-none focus-visible:underline", active && "text-brand-text")}>
                      {monthName(month.label)}
                    </button>
                    {soFar(month)}
                  </th>
                  <td className="px-3 py-3 text-right">{month.invoiceCount}</td>
                  <td className="px-3 py-3 text-right">{formatCedis(month.salesExcludingTaxPesewas)}</td>
                  {month.taxes.map((tax) => (
                    <td key={tax.code} className="px-3 py-3 text-right">
                      {formatCedis(tax.amountPesewas)}
                    </td>
                  ))}
                  <td className="px-3 py-3 text-right font-extrabold">{formatCedis(month.totalTaxPesewas)}</td>
                  <td className="whitespace-nowrap px-5 py-3 text-muted-foreground">{formatDate(month.dueBy)}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-border bg-muted font-extrabold">
              <th scope="row" className="px-5 py-3 text-left">{data.year}</th>
              <td className="px-3 py-3 text-right">{data.total.invoiceCount}</td>
              <td className="px-3 py-3 text-right">{formatCedis(data.total.salesExcludingTaxPesewas)}</td>
              {data.total.taxes.map((tax) => (
                <td key={tax.code} className="px-3 py-3 text-right">
                  {formatCedis(tax.amountPesewas)}
                </td>
              ))}
              <td className="px-3 py-3 text-right text-brand-text">{formatGHS(data.total.totalTaxPesewas)}</td>
              <td className="px-5 py-3" />
            </tr>
          </tfoot>
        </table>
      </div>

      <ul className="divide-y divide-border md:hidden">
        {data.months.map((month) => (
          <li key={month.month}>
            <button
              type="button"
              aria-current={month.month === selected || undefined}
              onClick={() => onSelect(month.month)}
              className={cn("flex w-full items-start gap-3 px-4 py-3.5 text-left outline-none focus-visible:bg-muted", month.month === selected && "bg-brand-soft/70")}
            >
              <span className="min-w-0 flex-1">
                <span className="font-extrabold">{monthName(month.label)}</span>
                <span className="mt-0.5 block text-xs text-subtle">
                  {month.invoiceCount} invoice{month.invoiceCount === 1 ? "" : "s"} · due {formatDate(month.dueBy)}
                  {month.month === thisMonth ? " · so far" : ""}
                </span>
              </span>
              <span className="font-extrabold tabular-nums">{formatGHS(month.totalTaxPesewas)}</span>
            </button>
          </li>
        ))}
        <li className="flex items-center justify-between bg-muted px-4 py-3.5 font-extrabold">
          <span>{data.year}</span>
          <span className="tabular-nums text-brand-text">{formatGHS(data.total.totalTaxPesewas)}</span>
        </li>
      </ul>
    </Card>
  )
}

function MonthDetail({ month }: { month: string }) {
  const detail = useVatMonth(month)
  const data = detail.data
  const [downloading, setDownloading] = useState(false)

  const download = async () => {
    setDownloading(true)
    try {
      await downloadVatCsv(month)
      toast.success(`${data?.label ?? month} VAT downloaded`)
    } catch (error) {
      toast.error(errorMessage(error, "The VAT report couldn't be downloaded."))
    } finally {
      setDownloading(false)
    }
  }

  if (detail.isError && !data) return <ErrorPanel error={detail.error} onRetry={() => void detail.refetch()} />

  return (
    <Card className="overflow-hidden" aria-busy={!data}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div className="min-w-0">
          {data ? (
            <>
              <h2 className="text-lg font-extrabold">{data.label}</h2>
              <p className="text-sm text-muted-foreground">Return and payment due by {formatDate(data.dueBy)}.</p>
            </>
          ) : (
            <Skeleton className="h-11 w-56" />
          )}
        </div>
        <Button variant="outline" disabled={!data || downloading} onClick={() => void download()}>
          <Download aria-hidden="true" /> {downloading ? "Downloading…" : "Download CSV"}
        </Button>
      </div>

      {data ? (
        <>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-5 py-4 tabular-nums sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
            <Stat label="Value excl. tax" value={formatCedis(data.salesExcludingTaxPesewas)} />
            {data.taxes.map((tax) => (
              <Stat key={tax.code} label={tax.name} value={formatCedis(tax.amountPesewas)} />
            ))}
            <Stat label="To pay GRA" value={formatGHS(data.totalTaxPesewas)} strong />
          </dl>
          {data.withoutVat.invoiceCount ? (
            <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
              Also {data.withoutVat.invoiceCount} invoice{data.withoutVat.invoiceCount === 1 ? "" : "s"} without VAT, {formatGHS(data.withoutVat.salesPesewas)} in all.
            </p>
          ) : null}

          {data.invoices.length === 0 ? (
            <p className="border-t border-border px-5 py-10 text-center text-sm text-muted-foreground">No invoices with VAT are dated in {data.label}.</p>
          ) : (
            <>
              <div className="overflow-x-auto border-t border-border max-md:hidden">
                <table className="w-full border-collapse text-sm tabular-nums">
                  <caption className="sr-only">Invoices with VAT dated in {data.label}</caption>
                  <thead>
                    <tr className="border-b border-border bg-muted text-left text-[11px] font-extrabold uppercase tracking-[0.08em] text-subtle">
                      <th scope="col" className="px-5 py-3">No.</th>
                      <th scope="col" className="px-3 py-3">Date</th>
                      <th scope="col" className="px-3 py-3">Customer</th>
                      <th scope="col" className={headCell}>Value excl. tax</th>
                      {data.taxes.map((tax) => (
                        <th key={tax.code} scope="col" className={headCell}>
                          {tax.name}
                        </th>
                      ))}
                      <th scope="col" className="px-5 py-3 text-right">Total tax</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.invoices.map((invoice) => (
                      <tr key={invoice.id} className="border-b border-border last:border-0 hover:bg-muted/70">
                        <td className="px-5 py-3">
                          <Link to={APP_ROUTES.invoice(invoice.id)} className="font-extrabold hover:text-brand-text">
                            {invoice.numberFormatted}
                          </Link>
                          <span className={cn("block text-xs font-semibold", invoice.status === "PAID" ? "text-success" : "text-subtle")}>{invoice.status === "PAID" ? "Paid" : "Unpaid"}</span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-muted-foreground">{formatDate(invoice.issueDate)}</td>
                        <td className="max-w-[240px] truncate px-3 py-3 font-bold">{invoice.customer}</td>
                        <td className="px-3 py-3 text-right">{formatCedis(invoice.salesExcludingTaxPesewas)}</td>
                        {invoice.taxes.map((tax) => (
                          <td key={tax.code} className="px-3 py-3 text-right">
                            {formatCedis(tax.amountPesewas)}
                          </td>
                        ))}
                        <td className="px-5 py-3 text-right font-extrabold">{formatCedis(invoice.totalTaxPesewas)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-border border-t border-border md:hidden">
                {data.invoices.map((invoice) => (
                  <li key={invoice.id}>
                    <Link to={APP_ROUTES.invoice(invoice.id)} className="flex items-start gap-3 px-4 py-3.5 outline-none focus-visible:bg-muted">
                      <span className="min-w-0 flex-1">
                        <span className="font-extrabold tabular-nums">{invoice.numberFormatted}</span>
                        <span className="mt-1 block truncate font-bold">{invoice.customer}</span>
                        <span className="mt-0.5 block text-xs text-subtle">
                          {formatDate(invoice.issueDate)} · {invoice.status === "PAID" ? "Paid" : "Unpaid"} · on {formatCedis(invoice.salesExcludingTaxPesewas)}
                        </span>
                      </span>
                      <span className="font-extrabold tabular-nums">{formatGHS(invoice.totalTaxPesewas)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      ) : (
        <div className="grid gap-3 px-5 py-5">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      )}
    </Card>
  )
}

function Stat({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-subtle">{label}</dt>
      <dd className={cn("mt-1 text-lg font-extrabold", strong && "text-brand-text")}>{value}</dd>
    </div>
  )
}
