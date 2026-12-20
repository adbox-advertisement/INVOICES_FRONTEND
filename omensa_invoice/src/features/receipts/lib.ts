import type { PaymentMethod, Receipt } from "./types"

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: "Cash",
  MOBILE_MONEY: "Mobile Money",
  BANK_TRANSFER: "Bank transfer",
  CHEQUE: "Cheque",
}

/** What the reference field holds for each method; cash has none. */
export const REFERENCE_LABEL: Record<PaymentMethod, string | null> = {
  CASH: null,
  MOBILE_MONEY: "Transaction ID",
  BANK_TRANSFER: "Bank reference",
  CHEQUE: "Cheque number",
}

export const METHODS = Object.keys(METHOD_LABEL) as PaymentMethod[]

/** "Official Receipt 0000001 - Samasila": the print title, which browsers use as the PDF name. */
export function receiptTitle(receipt: { numberFormatted: string; receivedFrom: { name: string } }) {
  return `Official Receipt ${receipt.numberFormatted} - ${receipt.receivedFrom.name}`.replace(/[\\/:*?"<>|]+/g, " ")
}

/** Part payment, the last of several, or the whole amount at once. */
export function paymentFor(receipt: Pick<Receipt, "previouslyReceivedPesewas" | "balanceAfterPesewas">) {
  if (receipt.balanceAfterPesewas > 0) return "Part payment"
  return receipt.previouslyReceivedPesewas > 0 ? "Final payment" : "Full payment"
}
