import { useQuery } from "@tanstack/react-query"
import { isAxiosError } from "axios"
import { api } from "@/api/client"

export const signatureKey = (userId: string | null | undefined) => ["signature", userId ?? null] as const

/** A user's signature (PNG) as a data URL, or null when they have none. Saved invoices carry their own. */
async function fetchSignature(userId: string, signal?: AbortSignal) {
  try {
    const { data } = await api.get<Blob>(`/users/${userId}/signature`, { responseType: "blob", signal })
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(data)
    })
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 404) return null
    throw error
  }
}

export function useSignature(userId: string | null | undefined) {
  return useQuery({
    queryKey: signatureKey(userId),
    queryFn: ({ signal }) => fetchSignature(userId!, signal),
    enabled: Boolean(userId),
    staleTime: 10 * 60_000,
    retry: false,
  })
}
