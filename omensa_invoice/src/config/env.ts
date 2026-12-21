// Vite exposes these values to the browser. Never put secrets in VITE_* variables.
// `npm run dev` reads .env.development (local), builds read .env.production (live).
const appEnv = import.meta.env.VITE_APP_ENV?.trim() || (import.meta.env.PROD ? "production" : "local")

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_URL?.trim().replace(/\/$/, "") || "/api/v1",
  /** "local" on your machine, "production" on the live site. */
  appEnv,
  isLive: appEnv === "production",
} as const
