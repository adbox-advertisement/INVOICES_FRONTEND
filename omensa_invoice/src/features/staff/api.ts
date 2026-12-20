import { api } from "@/api/client"
import { userSchema } from "@/features/auth"

export interface StaffInput {
  name: string
  email: string
  phone?: string | null
  role: "ADMIN" | "STAFF"
  password?: string
  isActive?: boolean
}

export async function listStaff(signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/users", { signal })
  return userSchema.array().parse(data)
}

export async function createStaff(input: StaffInput & { password: string }) {
  const { isActive, ...body } = input
  const { data } = await api.post<unknown>("/users", body)
  const user = userSchema.parse(data)
  // A new account can sign in; a signatory-only placeholder is switched off straight after.
  if (isActive === false) return updateStaff(user.id, { isActive: false })
  return user
}

export async function updateStaff(id: string, input: Partial<StaffInput>) {
  const { data } = await api.patch<unknown>(`/users/${id}`, input)
  return userSchema.parse(data)
}

/** PUT /users/:id/signature: a PNG of at most 600 × 220 px (see signature-image.ts). */
export async function uploadSignature(id: string, png: Blob) {
  const form = new FormData()
  form.append("file", png, "signature.png")
  // The client's default JSON content type would make axios send the form as JSON; this lets
  // the browser send it as multipart with its own boundary.
  const { data } = await api.put<unknown>(`/users/${id}/signature`, form, { headers: { "Content-Type": "multipart/form-data" } })
  return userSchema.parse(data)
}

export async function removeSignature(id: string) {
  await api.delete(`/users/${id}/signature`)
}
