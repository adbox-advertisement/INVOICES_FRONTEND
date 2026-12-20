import type { InvoiceStatus, InvoiceType } from "../types"

export const TYPE_LABEL: Record<InvoiceType, string> = { INVOICE: "Invoice", PROFORMA: "Pro Forma" }
export const STATUS_LABEL: Record<InvoiceStatus, string> = { UNPAID: "Unpaid", PAID: "Paid", VOID: "Void" }

/** "Pro Forma Invoice 0001535 - Samasila": the print title, which browsers use as the PDF name. */
export function documentTitle(doc: { type: InvoiceType; numberFormatted: string; billTo: { name: string } }) {
  const title = `${doc.type === "PROFORMA" ? "Pro Forma Invoice" : "Invoice"} ${doc.numberFormatted}${doc.billTo.name ? ` - ${doc.billTo.name}` : ""}`
  return title.replace(/[\\/:*?"<>|]+/g, " ")
}

export function padNumber(n: number) {
  return String(n).padStart(7, "0")
}
