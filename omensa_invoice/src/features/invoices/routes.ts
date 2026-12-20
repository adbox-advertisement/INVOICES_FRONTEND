import type { RouteObject } from "react-router-dom"

export const invoiceRoutes: RouteObject[] = [
  { path: "invoices", lazy: async () => ({ Component: (await import("./pages/HistoryPage")).HistoryPage }) },
  { path: "invoices/new", lazy: async () => ({ Component: (await import("./pages/EditorPage")).NewInvoicePage }) },
  { path: "invoices/:id", lazy: async () => ({ Component: (await import("./pages/InvoicePage")).InvoicePage }) },
  { path: "invoices/:id/edit", lazy: async () => ({ Component: (await import("./pages/EditorPage")).EditInvoicePage }) },
]
