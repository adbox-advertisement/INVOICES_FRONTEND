// Invoice dates are calendar days, "2026-10-20". Timestamps (createdAt, paidAt) are ISO 8601.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const pad = (n: number) => String(n).padStart(2, "0")

export function toDateOnly(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDateOnly(value: string) {
  const [y, m, d] = value.split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export function today() {
  return toDateOnly(new Date())
}

export function addDays(value: string, days: number) {
  const date = parseDateOnly(value)
  date.setDate(date.getDate() + days)
  return toDateOnly(date)
}

/** "2026-10-20" -> "20 Oct 2026" */
export function formatDate(value: string | null | undefined) {
  if (!value) return "—"
  const date = parseDateOnly(value)
  return Number.isNaN(date.getTime()) ? "—" : `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

/** An ISO timestamp -> "20 Oct 2026, 14:22" */
export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function monthLabel(date: Date) {
  return MONTHS[date.getMonth()]
}

/** The first and last day of the month `offset` months from this one (0 = this month). */
export function monthRange(offset: number, from = new Date()) {
  const start = new Date(from.getFullYear(), from.getMonth() + offset, 1)
  const end = new Date(from.getFullYear(), from.getMonth() + offset + 1, 0)
  return { start, from: toDateOnly(start), to: toDateOnly(end) }
}

export function greeting(now = new Date()) {
  const hour = now.getHours()
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
}
