import { FilePlus2, Menu } from "lucide-react"
import { useEffect, useState } from "react"
import { Link, Outlet, useLocation, useNavigation } from "react-router-dom"
import { OmensaLogo } from "@/components/brand/OmensaLogo"
import { Sidebar, SidebarContent } from "@/components/layout/Sidebar"
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { APP_ROUTES } from "@/routes/paths"

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const navigation = useNavigation()
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-svh lg:pl-[264px]">
      <a href="#content" className="sr-only z-50 rounded-lg bg-card px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Sidebar />
      {navigation.state !== "idle" ? (
        <div role="status" className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-brand/15 lg:left-[264px]">
          <div className="h-full w-1/3 animate-pulse bg-brand" />
          <span className="sr-only">Loading…</span>
        </div>
      ) : null}

      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-white/10 bg-ink px-4 text-white lg:hidden">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger className="-ml-1 flex size-10 items-center justify-center rounded-lg outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-white/30" aria-label="Open menu">
            <Menu className="size-5" aria-hidden="true" />
          </SheetTrigger>
          <SheetContent>
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Create documents and browse the invoice register.</SheetDescription>
            <SidebarContent onNavigate={() => setMenuOpen(false)} />
          </SheetContent>
        </Sheet>
        <Link to={APP_ROUTES.dashboard} aria-label="Omensa Invoicing, go to dashboard" className="flex h-10 items-center rounded outline-none focus-visible:ring-3 focus-visible:ring-white/30">
          <OmensaLogo className="h-8 w-auto text-white" />
        </Link>
        <Link to={`${APP_ROUTES.newInvoice}?type=INVOICE`} className="ml-auto flex h-9 items-center gap-2 rounded-lg bg-brand px-3 text-[13px] font-bold outline-none hover:bg-brand-hover focus-visible:ring-3 focus-visible:ring-white/40">
          <FilePlus2 className="size-4" aria-hidden="true" />
          New
        </Link>
      </header>

      <main id="content" tabIndex={-1} className="mx-auto w-full max-w-[1440px] outline-none">
        <Outlet />
      </main>
    </div>
  )
}
