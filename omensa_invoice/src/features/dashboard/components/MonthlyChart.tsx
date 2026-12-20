import { useState } from "react"
import { formatGHS } from "@/lib/money"
import { cn } from "@/lib/utils"

export interface MonthPoint {
  label: string
  /** "October 2026", for the tooltip and the table. */
  longLabel: string
  paidPesewas: number
  unpaidPesewas: number
  count: number
}

const axis = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })

// Nice round gridline steps for the axis: 1, 2, 2.5, 5 × 10^n.
function niceMax(value: number) {
  if (value <= 0) return 1
  const exponent = Math.pow(10, Math.floor(Math.log10(value)))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * exponent >= value / 4) ?? 10
  return Math.ceil(value / (step * exponent)) * step * exponent
}

/** Invoiced per month: one series, so no legend; the title names it. Hover or focus a month for its split. */
export function MonthlyChart({ points }: { points: MonthPoint[] }) {
  const [active, setActive] = useState<number | null>(null)
  const totals = points.map((point) => point.paidPesewas + point.unpaidPesewas)
  const max = niceMax(Math.max(...totals))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max)
  const shown = active ?? points.length - 1

  return (
    <div>
      <div className="relative h-[220px] pl-11" onMouseLeave={() => setActive(null)}>
        <div aria-hidden="true" className="absolute inset-y-0 left-0 right-0">
          {ticks.map((tick) => (
            <div key={tick} className="absolute left-0 right-0 flex items-center gap-2" style={{ bottom: `${(tick / max) * 100}%`, transform: "translateY(50%)" }}>
              <span className="w-9 text-right text-[10.5px] font-semibold tabular-nums text-subtle">{axis.format(tick / 100)}</span>
              <span className={cn("h-px flex-1", tick === 0 ? "bg-input" : "bg-border/70")} />
            </div>
          ))}
        </div>
        <div className="relative flex h-full items-end gap-3 sm:gap-5" role="group" aria-label="Invoiced per month">
          {points.map((point, index) => {
            const total = totals[index]
            const height = (total / max) * 100
            const isActive = shown === index
            return (
              <button
                key={point.longLabel}
                type="button"
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                aria-label={`${point.longLabel}: ${formatGHS(total)} invoiced, ${formatGHS(point.paidPesewas)} paid, ${point.count} invoices`}
                className="group relative flex h-full flex-1 cursor-default items-end justify-center rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                <span
                  className={cn("block w-full max-w-12 rounded-t-[4px] transition-[height,opacity] duration-500", total ? "bg-[#C10B0B] dark:bg-[#E0444B]" : "bg-transparent", active !== null && !isActive && "opacity-45")}
                  style={{ height: `${Math.max(height, total ? 1.5 : 0)}%` }}
                />
              </button>
            )
          })}
        </div>
      </div>
      <div aria-hidden="true" className="mt-2 flex gap-3 pl-11 sm:gap-5">
        {points.map((point, index) => (
          <span key={point.longLabel} className={cn("flex-1 text-center text-[11px] font-bold", shown === index ? "text-foreground" : "text-subtle")}>
            {point.label}
          </span>
        ))}
      </div>

      {points[shown] ? (
        <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl bg-muted px-4 py-3 text-sm" aria-live="polite">
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-subtle">{points[shown].longLabel}</p>
            <p className="mt-0.5 font-extrabold tabular-nums">{formatGHS(totals[shown])}</p>
          </div>
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-subtle">Paid</p>
            <p className="mt-0.5 font-bold tabular-nums">{formatGHS(points[shown].paidPesewas)}</p>
          </div>
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-subtle">Invoices</p>
            <p className="mt-0.5 font-bold tabular-nums">{points[shown].count}</p>
          </div>
        </div>
      ) : null}

    </div>
  )
}
