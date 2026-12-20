import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { searchCustomers, searchProducts } from "./api"

export function useDebounced<T>(value: T, delay = 250) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}

export function useCustomerSuggestions(term: string) {
  const search = useDebounced(term.trim())
  return useQuery({
    queryKey: ["catalogue", "customers", search],
    queryFn: ({ signal }) => searchCustomers(search, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}

export function useProductSuggestions(term: string) {
  const search = useDebounced(term.trim())
  return useQuery({
    queryKey: ["catalogue", "products", search],
    queryFn: ({ signal }) => searchProducts(search, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}
