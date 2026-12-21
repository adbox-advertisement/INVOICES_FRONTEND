import type { Invoice } from "../types"
import type { DocumentData } from "./InvoiceDocument"

/** A saved invoice, as the document prints it. */
export function invoiceToDocument(invoice: Invoice): DocumentData {
  return {
    type: invoice.type,
    numberFormatted: invoice.numberFormatted,
    issueDate: invoice.issueDate,
    validUntil: invoice.validUntil,
    status: invoice.status,
    billTo: invoice.billTo,
    items: invoice.items,
    subtotalPesewas: invoice.subtotalPesewas,
    discountPesewas: invoice.discountPesewas,
    totalExcludingTaxPesewas: invoice.totalExcludingTaxPesewas ?? invoice.subtotalPesewas - invoice.discountPesewas,
    taxLabel: invoice.taxLabel,
    taxes: invoice.taxes,
    taxPesewas: invoice.taxPesewas,
    totalPesewas: invoice.totalPesewas,
    notes: invoice.notes,
    preparedBy: invoice.preparedBy,
    authorisedBy: invoice.authorisedBy,
  }
}
