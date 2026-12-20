import { redirect, type LoaderFunctionArgs } from "react-router-dom"
import { hasSession } from "@/lib/auth-session"
import { APP_ROUTES } from "./paths"

export function requireSession({ request }: LoaderFunctionArgs) {
  if (hasSession()) return null
  const { pathname, search } = new URL(request.url)
  return redirect(`${APP_ROUTES.login}?next=${encodeURIComponent(pathname + search)}`)
}

export function redirectIfSignedIn() {
  return hasSession() ? redirect(APP_ROUTES.dashboard) : null
}

export function redirectHome() {
  return redirect(hasSession() ? APP_ROUTES.dashboard : APP_ROUTES.login)
}
