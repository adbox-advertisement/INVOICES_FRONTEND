import { createBrowserRouter } from "react-router-dom"
import { PageLoading } from "@/components/feedback/PageLoading"
import { RouteErrorPage } from "@/components/feedback/RouteErrorPage"
import { authRoutes } from "@/features/auth"
import { dashboardRoutes } from "@/features/dashboard"
import { invoiceRoutes } from "@/features/invoices"
import { receiptRoutes } from "@/features/receipts"
import { staffRoutes } from "@/features/staff"
import { vatRoutes } from "@/features/vat"
import { AppLayout } from "@/layouts/AppLayout"
import { redirectHome, requireSession } from "./guards"
import { APP_ROUTES } from "./paths"

export function createAppRouter() {
  return createBrowserRouter([
    {
      ErrorBoundary: RouteErrorPage,
      HydrateFallback: PageLoading,
      children: [
        { path: APP_ROUTES.root, loader: redirectHome },
        ...authRoutes,
        {
          Component: AppLayout,
          loader: requireSession,
          shouldRevalidate: () => true,
          ErrorBoundary: RouteErrorPage,
          children: [...dashboardRoutes, ...invoiceRoutes, ...receiptRoutes, ...vatRoutes, ...staffRoutes, { path: "*", Component: () => <RouteErrorPage notFound /> }],
        },
      ],
    },
  ])
}
