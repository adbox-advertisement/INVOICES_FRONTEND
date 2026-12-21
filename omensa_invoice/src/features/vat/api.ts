import { api } from "@/api/client"
import { saveDownload } from "@/lib/download"
import { vatMonthSchema, vatYearSchema } from "./types"

export async function getVatYear(year: number, signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/vat/months", { params: { year }, signal })
  return vatYearSchema.parse(data)
}

export async function getVatMonth(month: string, signal?: AbortSignal) {
  const { data } = await api.get<unknown>(`/vat/months/${month}`, { signal })
  return vatMonthSchema.parse(data)
}

/** The month's invoices with VAT and a total row, for the accountant or GRA. */
export async function downloadVatCsv(month: string) {
  const response = await api.get<Blob>(`/vat/months/${month}/export.csv`, { responseType: "blob" })
  saveDownload(response, `omensa-vat-${month}.csv`)
}
