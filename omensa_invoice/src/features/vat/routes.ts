import type { RouteObject } from "react-router-dom"

export const vatRoutes: RouteObject[] = [{ path: "vat", lazy: async () => ({ Component: (await import("./pages/VatPage")).VatPage }) }]
