import { api } from "@/api/client"
import { clearSession, sessionSchema, storeSession } from "@/lib/auth-session"
import { userSchema } from "./types"

export async function getCurrentUser(signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/auth/me", { signal })
  return userSchema.parse(data)
}

export async function login(email: string, password: string) {
  const { data } = await api.post<unknown>("/auth/login", { email, password })
  storeSession(sessionSchema.parse(data))
  return userSchema.parse((data as { user?: unknown }).user)
}

export async function logout() {
  try {
    await api.post("/auth/logout")
  } finally {
    clearSession()
  }
}
