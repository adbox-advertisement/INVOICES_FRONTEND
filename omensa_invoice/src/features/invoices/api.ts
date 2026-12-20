import { api } from "@/api/client"
import {
  invoiceEventSchema,
  invoicePageSchema,
  invoiceSchema,
  nextNumberSchema,
  type InvoiceFilters,
  type InvoiceInput,
  type InvoiceListQuery,
} from "./types"

// Only the filters that are set, so the URL stays short and the server's defaults apply.
function params(query: InvoiceListQuery) {
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== ""))
}

export async function listInvoices(query: InvoiceListQuery, signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/invoices", { params: params(query), signal })
  return invoicePageSchema.parse(data)
}

export async function getInvoice(id: string, signal?: AbortSignal) {
  const { data } = await api.get<unknown>(`/invoices/${id}`, { signal })
  return invoiceSchema.parse(data)
}

export async function getInvoiceEvents(id: string, signal?: AbortSignal) {
  const { data } = await api.get<unknown>(`/invoices/${id}/events`, { signal })
  return invoiceEventSchema.array().parse(data)
}

/**
 * The number a save will get: the next one or, for a number typed by hand, it or the next free one after it
 * (a used number moves on). `invoiceId` is the document being edited, whose own number counts as free.
 */
export async function getNextNumber(query: { number?: number; invoiceId?: string } = {}, signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/invoices/next-number", { params: query, signal })
  return nextNumberSchema.parse(data)
}

export async function createInvoice(input: InvoiceInput) {
  const { data } = await api.post<unknown>("/invoices", input)
  return invoiceSchema.parse(data)
}

export async function updateInvoice(id: string, input: Omit<InvoiceInput, "status" | "sourceId">) {
  const { data } = await api.put<unknown>(`/invoices/${id}`, input)
  return invoiceSchema.parse(data)
}

export async function setInvoiceStatus(id: string, status: "PAID" | "UNPAID") {
  const { data } = await api.patch<unknown>(`/invoices/${id}/status`, { status })
  return invoiceSchema.parse(data)
}

export async function voidInvoice(id: string, reason: string | null) {
  const { data } = await api.post<unknown>(`/invoices/${id}/void`, { reason })
  return invoiceSchema.parse(data)
}

/** The register as CSV, with the same filters as the list. Fetched with the sign-in header, then saved. */
export async function downloadInvoiceCsv(filters: InvoiceFilters) {
  const response = await api.get<Blob>("/invoices/export.csv", { params: params(filters), responseType: "blob" })
  const disposition = String(response.headers["content-disposition"] ?? "")
  const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? "omensa-invoice-register.csv"
  const url = URL.createObjectURL(response.data)
  const link = Object.assign(document.createElement("a"), { href: url, download: name })
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
