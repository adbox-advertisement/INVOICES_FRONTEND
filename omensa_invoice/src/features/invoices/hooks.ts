import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { settingsKey } from "@/features/settings"
import {
  createInvoice,
  getInvoice,
  getInvoiceEvents,
  getNextNumber,
  listInvoices,
  setInvoiceStatus,
  updateInvoice,
  voidInvoice,
} from "./api"
import type { Invoice, InvoiceInput, InvoiceListQuery } from "./types"

export const invoiceKeys = {
  all: ["invoices"] as const,
  list: (query: InvoiceListQuery) => ["invoices", "list", query] as const,
  detail: (id: string) => ["invoices", "detail", id] as const,
  events: (id: string) => ["invoices", "events", id] as const,
  nextNumber: ["invoices", "next-number"] as const,
}

export function useInvoices(query: InvoiceListQuery, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: invoiceKeys.list(query),
    queryFn: ({ signal }) => listInvoices(query, signal),
    placeholderData: keepPreviousData,
    ...options,
  })
}

export function useInvoice(id: string | undefined) {
  return useQuery({
    queryKey: invoiceKeys.detail(id ?? ""),
    queryFn: ({ signal }) => getInvoice(id!, signal),
    enabled: Boolean(id),
  })
}

export function useInvoiceEvents(id: string) {
  return useQuery({ queryKey: invoiceKeys.events(id), queryFn: ({ signal }) => getInvoiceEvents(id, signal) })
}

/** The number a save will get; with `typed`, what that typed number saves as. */
export function useNextNumber({ enabled = true, typed, invoiceId }: { enabled?: boolean; typed?: number; invoiceId?: string } = {}) {
  return useQuery({
    queryKey: [...invoiceKeys.nextNumber, typed ?? null, invoiceId ?? null],
    queryFn: ({ signal }) => getNextNumber({ number: typed, invoiceId }, signal),
    enabled,
    staleTime: 0,
  })
}

// Any save changes lists, totals, the next number and the catalogue's last prices.
function useInvalidateAfterSave() {
  const queryClient = useQueryClient()
  return (invoice: Invoice) => {
    queryClient.setQueryData(invoiceKeys.detail(invoice.id), invoice)
    void queryClient.invalidateQueries({ queryKey: invoiceKeys.all })
    void queryClient.invalidateQueries({ queryKey: settingsKey })
    void queryClient.invalidateQueries({ queryKey: ["catalogue"] })
  }
}

export function useCreateInvoice() {
  const onSaved = useInvalidateAfterSave()
  return useMutation({ mutationFn: (input: InvoiceInput) => createInvoice(input), onSuccess: onSaved })
}

export function useUpdateInvoice(id: string) {
  const onSaved = useInvalidateAfterSave()
  return useMutation({ mutationFn: (input: Omit<InvoiceInput, "status" | "sourceId">) => updateInvoice(id, input), onSuccess: onSaved })
}

export function useSetInvoiceStatus(id: string) {
  const onSaved = useInvalidateAfterSave()
  return useMutation({ mutationFn: (status: "PAID" | "UNPAID") => setInvoiceStatus(id, status), onSuccess: onSaved })
}

export function useVoidInvoice(id: string) {
  const onSaved = useInvalidateAfterSave()
  return useMutation({ mutationFn: (reason: string | null) => voidInvoice(id, reason), onSuccess: onSaved })
}

/** Mark paid or unpaid from a list row, where the invoice isn't known in advance. */
export function useQuickStatus() {
  const onSaved = useInvalidateAfterSave()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: "PAID" | "UNPAID" }) => setInvoiceStatus(id, status),
    onSuccess: onSaved,
  })
}
