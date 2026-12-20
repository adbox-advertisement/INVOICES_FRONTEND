import { monthRange, toDateOnly } from "./dates"

/** Quick date ranges for the registers' "Period" filter. */
export const PERIODS = {
  any: { label: "Any time", range: () => ({ from: "", to: "" }) },
  month: { label: "This month", range: () => monthRange(0) },
  last: { label: "Last month", range: () => monthRange(-1) },
  quarter: { label: "Last 3 months", range: () => ({ from: monthRange(-2).from, to: monthRange(0).to }) },
  year: { label: "This year", range: () => ({ from: `${new Date().getFullYear()}-01-01`, to: toDateOnly(new Date()) }) },
} as const

export type Period = keyof typeof PERIODS
export const PERIOD_KEYS = Object.keys(PERIODS) as Period[]

/** The period a from/to pair matches, if any. */
export function periodOf(from: string | undefined, to: string | undefined): Period | undefined {
  return PERIOD_KEYS.find((key) => {
    const range = PERIODS[key].range()
    return range.from === (from ?? "") && range.to === (to ?? "")
  })
}
