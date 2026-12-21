/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "local" (`npm run dev`, .env.development) or "production" (builds, .env.production). */
  readonly VITE_APP_ENV?: string
  /** The API's base URL; empty to go through the dev server's proxy. */
  readonly VITE_API_URL?: string
}
