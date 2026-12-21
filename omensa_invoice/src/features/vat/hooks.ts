import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { invoiceKeys } from "@/features/invoices"
import { getVatMonth, getVatYear } from "./api"

// Under the invoices' key, so saving, voiding or deleting one refreshes the VAT too.
export const vatKeys = {
  year: (year: number) => [...invoiceKeys.all, "vat", "year", year] as const,
  month: (month: string) => [...invoiceKeys.all, "vat", "month", month] as const,
}

export function useVatYear(year: number) {
  return useQuery({ queryKey: vatKeys.year(year), queryFn: ({ signal }) => getVatYear(year, signal), placeholderData: keepPreviousData })
}

export function useVatMonth(month: string | null) {
  return useQuery({ queryKey: vatKeys.month(month ?? ""), queryFn: ({ signal }) => getVatMonth(month!, signal), enabled: Boolean(month) })
}
