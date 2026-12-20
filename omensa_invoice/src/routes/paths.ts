export const APP_ROUTES = {
  root: "/",
  login: "/login",
  dashboard: "/dashboard",
  history: "/invoices",
  newInvoice: "/invoices/new",
  invoice: (id: string) => `/invoices/${id}`,
  editInvoice: (id: string) => `/invoices/${id}/edit`,
} as const
