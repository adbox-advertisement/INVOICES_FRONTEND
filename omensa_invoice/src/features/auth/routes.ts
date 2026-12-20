import type { RouteObject } from "react-router-dom"
import { APP_ROUTES } from "@/routes/paths"
import { redirectIfSignedIn } from "@/routes/guards"

export const authRoutes: RouteObject[] = [
  {
    path: APP_ROUTES.login,
    loader: redirectIfSignedIn,
    lazy: async () => ({ Component: (await import("./pages/LoginPage")).LoginPage }),
  },
]
