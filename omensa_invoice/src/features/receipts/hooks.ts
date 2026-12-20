import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { settingsKey } from "@/features/settings"
import { createReceipt, getReceipt, listReceipts, voidReceipt } from "./api"
import type { Receipt, ReceiptInput, ReceiptListQuery } from "./types"

export const receiptKeys = {
  all: ["receipts"] as const,
  list: (query: ReceiptListQuery) => ["receipts", "list", query] as const,
  detail: (id: string) => ["receipts", "detail", id] as const,
}

export function useReceipts(query: ReceiptListQuery, options: { enabled?: boolean } = {}) {
  return useQuery({ queryKey: receiptKeys.list(query), queryFn: ({ signal }) => listReceipts(query, signal), placeholderData: keepPreviousData, ...options })
}

export function useReceipt(id: string) {
  return useQuery({ queryKey: receiptKeys.detail(id), queryFn: ({ signal }) => getReceipt(id, signal) })
}

// A receipt changes its invoice (received, balance, status, history) and every total.
function useAfterReceipt() {
  const queryClient = useQueryClient()
  return (receipt: Receipt) => {
    queryClient.setQueryData(receiptKeys.detail(receipt.id), receipt)
    void queryClient.invalidateQueries({ queryKey: receiptKeys.all })
    void queryClient.invalidateQueries({ queryKey: ["invoices"] })
    void queryClient.invalidateQueries({ queryKey: settingsKey })
  }
}

export function useCreateReceipt() {
  const onDone = useAfterReceipt()
  return useMutation({ mutationFn: (input: ReceiptInput) => createReceipt(input), onSuccess: onDone })
}

export function useVoidReceipt(id: string) {
  const onDone = useAfterReceipt()
  return useMutation({ mutationFn: (reason: string | null) => voidReceipt(id, reason), onSuccess: onDone })
}
