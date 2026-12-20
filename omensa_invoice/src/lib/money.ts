// The API keeps money as GHS in pesewas (integers): GH₵ 1,990.00 is 199000.

const cedis = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const quantity = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 })

/** 199000 -> "1,990.00" */
export function formatCedis(pesewas: number) {
  return cedis.format(pesewas / 100)
}

/** 199000 -> "GH₵ 1,990.00" */
export function formatGHS(pesewas: number) {
  return `GH₵ ${formatCedis(pesewas)}`
}

/** Short form for stat tiles: 1,250,000 cedis -> "GH₵ 1.25M". */
export function formatGHSCompact(pesewas: number) {
  const value = pesewas / 100
  if (Math.abs(value) < 100_000) return formatGHS(pesewas)
  return `GH₵ ${new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(value)}`
}

export function formatQuantity(value: number) {
  return quantity.format(value)
}

/** What a cedis field holds ("1,990.5") -> pesewas (199050), or 0 when blank or invalid. */
export function cedisToPesewas(input: string | number) {
  const value = typeof input === "number" ? input : parseFloat(String(input).replace(/,/g, ""))
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) : 0
}

/** Pesewas -> the plain value a cedis field shows ("1990.5"), blank for 0. */
export function pesewasToInput(pesewas: number) {
  return pesewas ? String(pesewas / 100) : ""
}

/** The server's rule (invoice-totals.ts), so the preview shows what will be saved. */
export function lineAmount(quantityValue: number, unitPricePesewas: number) {
  return Math.round(quantityValue * unitPricePesewas)
}

export interface Totals {
  lines: number[]
  subtotal: number
  discount: number
  tax: number
  total: number
}

export function computeTotals(
  items: Array<{ quantity: number; unitPricePesewas: number }>,
  discountPesewas: number,
  taxRate: number,
): Totals {
  const lines = items.map((item) => lineAmount(item.quantity, item.unitPricePesewas))
  const subtotal = lines.reduce((sum, amount) => sum + amount, 0)
  const discount = Math.min(discountPesewas, subtotal)
  const tax = Math.round(((subtotal - discount) * taxRate) / 100)
  return { lines, subtotal, discount, tax, total: subtotal - discount + tax }
}

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"]
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"]
const SCALES = ["", "Thousand", "Million", "Billion", "Trillion"]

function under1000(n: number) {
  const hundreds = Math.floor(n / 100)
  const rest = n % 100
  const out: string[] = []
  if (hundreds) out.push(`${ONES[hundreds]} Hundred`)
  if (rest) {
    if (hundreds) out.push("and")
    out.push(rest < 20 ? ONES[rest] : TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : ""))
  }
  return out.join(" ")
}

function integerWords(n: number) {
  if (!n) return "Zero"
  const groups: number[] = []
  while (n > 0) {
    groups.push(n % 1000)
    n = Math.floor(n / 1000)
  }
  const parts: string[] = []
  for (let i = groups.length - 1; i >= 0; i--) {
    const group = groups[i]
    if (!group) continue
    let words = under1000(group)
    if (i === 0 && groups.length > 1 && group < 100) words = `and ${words}`
    parts.push(words + (SCALES[i] ? ` ${SCALES[i]}` : ""))
  }
  return parts.join(" ")
}

/** 199000 -> "One Thousand Nine Hundred and Ninety Ghana Cedis Only", as the paper invoice writes it. */
export function amountInWords(pesewas: number) {
  const whole = Math.floor(pesewas / 100)
  const rest = pesewas % 100
  let words = `${integerWords(whole)} Ghana Cedi${whole === 1 ? "" : "s"}`
  if (rest) words += ` and ${integerWords(rest)} Pesewa${rest === 1 ? "" : "s"}`
  return `${words} Only`
}
