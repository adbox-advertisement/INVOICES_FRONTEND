import { useQueryClient } from "@tanstack/react-query"
import { ChevronsUpDown, LogOut, Monitor, Moon, PenLine, Sun } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { logout, useCurrentUser } from "@/features/auth"
import { useTheme, type ThemeChoice } from "@/lib/theme"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"

const THEMES: Array<{ value: ThemeChoice; label: string; icon: typeof Sun }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "Match device", icon: Monitor },
]

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "?"
}

export function UserMenu() {
  const user = useCurrentUser()
  const { choice, setChoice } = useTheme()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const name = user.data?.name ?? "Signed in"

  const signOut = async () => {
    await queryClient.cancelQueries()
    try {
      await logout()
    } catch {
      /* A failed request must not keep this device signed in: the session is cleared anyway. */
    } finally {
      queryClient.clear()
      navigate(APP_ROUTES.login, { replace: true })
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left outline-none transition-colors hover:bg-white/5 focus-visible:ring-3 focus-visible:ring-white/30 data-[state=open]:bg-white/5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-extrabold text-white">{initials(name)}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-bold text-white">{name}</span>
          <span className="block truncate text-[11.5px] text-white/50">{user.data ? (user.data.role === "ADMIN" ? "Administrator" : "Staff") : " "}</span>
        </span>
        <ChevronsUpDown className="size-4 text-white/40" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-60">
        {user.data ? <DropdownMenuLabel className="truncate">{user.data.email}</DropdownMenuLabel> : null}
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="pb-1 pt-1.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em]">Theme</DropdownMenuLabel>
        {THEMES.map((theme) => (
          <DropdownMenuItem key={theme.value} onSelect={() => setChoice(theme.value)} className={cn(choice === theme.value && "font-bold text-brand-text [&_svg]:text-brand-text")}>
            <theme.icon aria-hidden="true" />
            {theme.label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate(APP_ROUTES.staff)}>
          <PenLine aria-hidden="true" />
          {user.data?.role === "ADMIN" ? "Staff & signatures" : "My signature"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
