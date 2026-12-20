import { QueryClient } from "@tanstack/react-query"
import { errorStatus } from "@/api/errors"

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // A 4xx (not found, not allowed, invalid) won't change by asking again.
        retry: (count, error) => {
          const status = errorStatus(error)
          return count < 1 && !(status && status >= 400 && status < 500)
        },
      },
      mutations: { retry: 0 },
    },
  })
}
