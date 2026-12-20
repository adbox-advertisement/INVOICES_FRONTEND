import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { getCurrentUser, login } from "./api"

export const currentUserKey = ["auth", "me"] as const

export function useCurrentUser() {
  return useQuery({
    queryKey: currentUserKey,
    queryFn: ({ signal }) => getCurrentUser(signal),
    staleTime: 5 * 60_000,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) => login(email, password),
    onSuccess: (user) => {
      queryClient.removeQueries()
      queryClient.setQueryData(currentUserKey, user)
    },
  })
}
