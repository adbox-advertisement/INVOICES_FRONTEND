export const APP_ROUTES = {
  root: "/",
  login: "/login",
  dashboard: "/dashboard",
  history: "/invoices",
  newInvoice: "/invoices/new",
  invoice: (id: string) => `/invoices/${id}`,
  editInvoice: (id: string) => `/invoices/${id}/edit`,
  receipts: "/receipts",
  staff: "/staff",
  vat: "/vat",
  receipt: (id: string) => `/receipts/${id}`,
} as const
