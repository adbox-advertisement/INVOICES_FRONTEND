import type { RouteObject } from "react-router-dom"

export const receiptRoutes: RouteObject[] = [
  { path: "receipts", lazy: async () => ({ Component: (await import("./pages/ReceiptsPage")).ReceiptsPage }) },
  { path: "receipts/:id", lazy: async () => ({ Component: (await import("./pages/ReceiptPage")).ReceiptPage }) },
]
