import { FilePlus2, FileText } from "lucide-react"
import { Link, useLocation } from "react-router-dom"
import { OmensaLogo } from "@/components/brand/OmensaLogo"
import { isNavItemActive, NAV_SECTIONS } from "@/config/navigation"
import { useCurrentUser } from "@/features/auth"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import hdpeFittings from "@/assets/products/hdpe-fittings.jpg"
import valves from "@/assets/products/valves.jpg"
import pprFittings from "@/assets/products/ppr-fittings.jpg"
import { UserMenu } from "./UserMenu"

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const { pathname, search } = useLocation()
  const isAdmin = useCurrentUser().data?.role === "ADMIN"
  const sections = NAV_SECTIONS.map((section) => ({ ...section, items: section.items.filter((item) => !item.adminOnly || isAdmin) })).filter((section) => section.items.length)
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto border-r border-white/5 bg-ink px-4 pb-4 pt-5 text-white">
      <Link to={APP_ROUTES.dashboard} onClick={onNavigate} className="flex items-end gap-3 rounded-lg px-2 outline-none focus-visible:ring-3 focus-visible:ring-white/30" aria-label="Omensa Invoicing, go to dashboard">
        <OmensaLogo className="h-[52px] w-auto text-white" />
        <span className="mb-1.5 border-l border-white/20 pl-3 text-[11px] font-bold uppercase leading-tight tracking-[0.14em] text-white/60">
          Invoicing
        </span>
      </Link>

      <div className="grid gap-2">
        <Link
          to={`${APP_ROUTES.newInvoice}?type=INVOICE`}
          onClick={onNavigate}
          className="flex h-11 items-center gap-2.5 rounded-xl bg-brand px-4 text-sm font-bold text-white shadow-[0_6px_18px_rgb(193_11_11/0.35)] outline-none transition-colors hover:bg-brand-hover focus-visible:ring-3 focus-visible:ring-white/40"
        >
          <FilePlus2 className="size-[18px]" aria-hidden="true" />
          New invoice
        </Link>
        <Link
          to={`${APP_ROUTES.newInvoice}?type=PROFORMA`}
          onClick={onNavigate}
          className="flex h-11 items-center gap-2.5 rounded-xl border border-white/15 px-4 text-sm font-bold text-white outline-none transition-colors hover:bg-white/8 focus-visible:ring-3 focus-visible:ring-white/30"
        >
          <FileText className="size-[18px]" aria-hidden="true" />
          New pro forma
        </Link>
      </div>

      <nav aria-label="Main" className="grid gap-5">
        {sections.map((section, index) => (
          <div key={section.title ?? index} className="grid gap-1">
            {section.title ? <p className="px-3 pb-1 text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-white/40">{section.title}</p> : null}
            {section.items.map((item) => {
              const active = isNavItemActive(item, pathname, search)
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative flex h-10 items-center gap-3 rounded-lg px-3 text-[13.5px] font-semibold outline-none transition-colors focus-visible:ring-3 focus-visible:ring-white/30",
                    active ? "bg-white/10 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                  )}
                >
                  {active ? <span aria-hidden="true" className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand-bright" /> : null}
                  <item.icon className={cn("size-[18px]", active ? "text-brand-bright" : "text-white/50")} strokeWidth={1.9} aria-hidden="true" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="mt-auto grid gap-3">
        <div className="overflow-hidden rounded-xl bg-white/[0.04] ring-1 ring-white/10">
          <div className="grid grid-cols-3 gap-px bg-white/10">
            {[hdpeFittings, valves, pprFittings].map((src) => (
              <div key={src} className="aspect-square bg-white">
                <img src={src} alt="" className="size-full object-cover" loading="lazy" />
              </div>
            ))}
          </div>
          <p className="px-3 py-2.5 text-center text-[11px] font-extrabold tracking-[0.12em] text-white/70">
            PVC <span className="text-brand-bright">|</span> PPR <span className="text-brand-bright">|</span> HDPE <span className="text-brand-bright">|</span> STEEL
          </p>
        </div>
        <UserMenu />
      </div>
    </div>
  )
}

export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 w-[264px] max-lg:hidden">
      <SidebarContent />
    </aside>
  )
}
