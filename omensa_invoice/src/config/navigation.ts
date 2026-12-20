import { Clock3, FileStack, FileText, LayoutDashboard, ReceiptText, type LucideIcon } from "lucide-react"
import { APP_ROUTES } from "@/routes/paths"

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  /** History shortcuts: the filters this entry opens the register with. */
  filters?: Record<string, string>
}

export const NAV_SECTIONS: Array<{ title?: string; items: NavItem[] }> = [
  { items: [{ label: "Dashboard", to: APP_ROUTES.dashboard, icon: LayoutDashboard }] },
  {
    title: "Records",
    items: [
      { label: "All documents", to: APP_ROUTES.history, icon: FileStack, filters: {} },
      { label: "Invoices", to: `${APP_ROUTES.history}?type=INVOICE`, icon: ReceiptText, filters: { type: "INVOICE" } },
      { label: "Pro formas", to: `${APP_ROUTES.history}?type=PROFORMA`, icon: FileText, filters: { type: "PROFORMA" } },
      { label: "Awaiting payment", to: `${APP_ROUTES.history}?type=INVOICE&status=UNPAID`, icon: Clock3, filters: { type: "INVOICE", status: "UNPAID" } },
    ],
  },
]

/** A history shortcut is current when the register shows exactly its type and status filters. */
export function isNavItemActive(item: NavItem, pathname: string, search: string) {
  if (!item.filters) return pathname === item.to
  if (pathname !== APP_ROUTES.history) return false
  const params = new URLSearchParams(search)
  return ["type", "status"].every((key) => (params.get(key) ?? "") === (item.filters?.[key] ?? ""))
}
