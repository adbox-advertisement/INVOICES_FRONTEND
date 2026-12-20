import { api } from "@/api/client"
import { receiptPageSchema, receiptSchema, type ReceiptInput, type ReceiptListQuery } from "./types"

const params = (query: ReceiptListQuery) => Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== ""))

export async function listReceipts(query: ReceiptListQuery, signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/receipts", { params: params(query), signal })
  return receiptPageSchema.parse(data)
}

export async function getReceipt(id: string, signal?: AbortSignal) {
  const { data } = await api.get<unknown>(`/receipts/${id}`, { signal })
  return receiptSchema.parse(data)
}

export async function createReceipt(input: ReceiptInput) {
  const { data } = await api.post<unknown>("/receipts", input)
  return receiptSchema.parse(data)
}

export async function voidReceipt(id: string, reason: string | null) {
  const { data } = await api.post<unknown>(`/receipts/${id}/void`, { reason })
  return receiptSchema.parse(data)
}
