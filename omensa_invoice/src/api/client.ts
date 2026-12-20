import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios"
import { env } from "@/config/env"
import { clearSession, readSession, sessionSchema, storeSession, type AuthSession } from "@/lib/auth-session"
import { APP_ROUTES } from "@/routes/paths"

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 20_000,
  headers: { "Content-Type": "application/json" },
})

api.interceptors.request.use((config) => {
  const token = readSession()?.accessToken
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let refreshing: Promise<AuthSession> | null = null

// Each refresh token works once, so requests that fail together share one refresh.
async function refreshSession(): Promise<AuthSession> {
  const session = readSession()
  if (!session?.refreshToken) throw new Error("No refresh token")
  const { data } = await axios.post<unknown>(
    `${env.apiBaseUrl}/auth/refresh`,
    { refreshToken: session.refreshToken },
    { timeout: 20_000 },
  )
  const refreshed = sessionSchema.parse(data)
  // A late refresh must not bring back a session that was signed out or replaced meanwhile.
  if (readSession()?.accessToken !== session.accessToken) throw new Error("Session changed")
  storeSession(refreshed)
  return refreshed
}

type RetriableRequest = InternalAxiosRequestConfig & { _retried?: boolean }

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const request = error.config as RetriableRequest | undefined
  const isAuthAction = request?.url?.startsWith("/auth/") && request.url !== "/auth/me"
  if (error.response?.status !== 401 || !request || request._retried || isAuthAction) {
    return Promise.reject(error)
  }
  request._retried = true

  // Another tab may already have swapped the tokens: use the new ones rather than spend the
  // (now used) refresh token again.
  const sent = String(request.headers.Authorization ?? "").replace(/^Bearer /, "")
  const stored = readSession()
  if (stored && stored.accessToken !== sent) {
    request.headers.Authorization = `Bearer ${stored.accessToken}`
    return api(request)
  }

  let session: AuthSession
  try {
    refreshing ??= refreshSession().finally(() => { refreshing = null })
    session = await refreshing
  } catch (refreshError) {
    if (readSession()?.accessToken === stored?.accessToken) {
      clearSession()
      if (window.location.pathname !== APP_ROUTES.login) {
        const next = window.location.pathname + window.location.search
        window.location.assign(`${APP_ROUTES.login}?next=${encodeURIComponent(next)}`)
      }
    }
    return Promise.reject(refreshError)
  }
  request.headers.Authorization = `Bearer ${session.accessToken}`
  return api(request)
})
