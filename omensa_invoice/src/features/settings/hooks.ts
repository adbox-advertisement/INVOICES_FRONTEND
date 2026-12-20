import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { getSettings, updateSettings } from "./api"

export const settingsKey = ["settings"] as const

export function useSettings() {
  return useQuery({ queryKey: settingsKey, queryFn: ({ signal }) => getSettings(signal), staleTime: 5 * 60_000 })
}

export function useUpdateSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: updateSettings,
    onSuccess: (settings) => queryClient.setQueryData(settingsKey, settings),
  })
}
