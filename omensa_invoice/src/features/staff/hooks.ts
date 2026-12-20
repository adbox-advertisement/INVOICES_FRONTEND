import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { currentUserKey } from "@/features/auth"
import { settingsKey } from "@/features/settings"
import { createStaff, listStaff, removeSignature, updateStaff, uploadSignature, type StaffInput } from "./api"
import { signatureKey } from "./signature"

export const staffKey = ["staff"] as const

export function useStaff(enabled = true) {
  return useQuery({ queryKey: staffKey, queryFn: ({ signal }) => listStaff(signal), enabled })
}

// Names and signatures print on invoices: refresh what shows them.
function useRefresh() {
  const queryClient = useQueryClient()
  return (userId?: string) => {
    void queryClient.invalidateQueries({ queryKey: staffKey })
    void queryClient.invalidateQueries({ queryKey: currentUserKey })
    void queryClient.invalidateQueries({ queryKey: settingsKey })
    void queryClient.invalidateQueries({ queryKey: ["invoices", "detail"] })
    void queryClient.invalidateQueries({ queryKey: ["receipts", "detail"] })
    if (userId) void queryClient.invalidateQueries({ queryKey: signatureKey(userId) })
  }
}

export function useCreateStaff() {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (input: StaffInput & { password: string }) => createStaff(input), onSuccess: () => refresh() })
}

export function useUpdateStaff(id: string) {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (input: Partial<StaffInput>) => updateStaff(id, input), onSuccess: () => refresh(id) })
}

export function useUploadSignature(id: string) {
  const refresh = useRefresh()
  return useMutation({ mutationFn: (png: Blob) => uploadSignature(id, png), onSuccess: () => refresh(id) })
}

export function useRemoveSignature(id: string) {
  const refresh = useRefresh()
  return useMutation({ mutationFn: () => removeSignature(id), onSuccess: () => refresh(id) })
}
