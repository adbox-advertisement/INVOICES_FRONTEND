import { z } from "zod"

// POST /auth/login and /auth/refresh both answer with a token pair (and the user).
export const sessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.string().optional(),
  expiresIn: z.number().optional(),
})

export type AuthSession = z.infer<typeof sessionSchema>

// Kept in localStorage so every tab of the shop computer stays signed in (the refresh token
// lasts 30 days). Signing out, or a refresh the server refuses, clears it.
const SESSION_KEY = "omensa-invoice-session"

export function readSession(): AuthSession | null {
  try {
    const value = window.localStorage.getItem(SESSION_KEY)
    if (!value) return null
    const result = sessionSchema.safeParse(JSON.parse(value))
    return result.success ? result.data : null
  } catch {
    return null
  }
}

export function storeSession(session: AuthSession) {
  const { accessToken, refreshToken, tokenType, expiresIn } = sessionSchema.parse(session)
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify({ accessToken, refreshToken, tokenType, expiresIn }))
  } catch {
    /* Storage blocked: the session lasts until the page is closed. */
  }
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    /* Nothing stored. */
  }
}

export function hasSession() {
  return Boolean(readSession()?.accessToken)
}
