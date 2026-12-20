import type { RouteObject } from "react-router-dom"

export const staffRoutes: RouteObject[] = [{ path: "staff", lazy: async () => ({ Component: (await import("./pages/StaffPage")).StaffPage }) }]
