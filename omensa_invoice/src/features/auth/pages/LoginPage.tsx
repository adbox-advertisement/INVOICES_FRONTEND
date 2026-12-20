import { Eye, EyeOff, LockKeyhole } from "lucide-react"
import { useEffect, useState, type FormEvent } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { errorMessage, errorStatus } from "@/api/errors"
import { OmensaLogo } from "@/components/brand/OmensaLogo"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { APP_ROUTES } from "@/routes/paths"
import hdpeCompression from "@/assets/products/hdpe-compression.jpg"
import hdpeFittings from "@/assets/products/hdpe-fittings.jpg"
import pprFittings from "@/assets/products/ppr-fittings.jpg"
import pvcFittings from "@/assets/products/pvc-fittings.jpg"
import steelFittings from "@/assets/products/steel-fittings.jpg"
import valves from "@/assets/products/valves.jpg"
import weldingMachine from "@/assets/products/welding-machine.jpg"
import { useLogin } from "../hooks"

const TILES = [
  { src: valves, label: "Valves & adaptors", className: "col-span-2" },
  { src: hdpeFittings, label: "HDPE fittings" },
  { src: pprFittings, label: "PPR fittings" },
  { src: pvcFittings, label: "uPVC / PVC" },
  { src: hdpeCompression, label: "Compression" },
  { src: steelFittings, label: "Steel fittings" },
  { src: weldingMachine, label: "Welding machines", className: "col-span-2" },
]

function safeNext(value: string | null) {
  // Only paths inside this app: never an outside address passed in the link.
  return value && value.startsWith("/") && !value.startsWith("//") && !value.startsWith(APP_ROUTES.login) ? value : APP_ROUTES.dashboard
}

export function LoginPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const login = useLogin()

  useEffect(() => {
    document.title = "Sign in | Omensa Invoicing"
  }, [])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (login.isPending) return
    login.mutate({ email: email.trim(), password }, { onSuccess: () => navigate(safeNext(params.get("next")), { replace: true }) })
  }

  const status = errorStatus(login.error)
  const error = !login.isError
    ? ""
    : status === 401
      ? "That email and password don't match an active account."
      : status === 429
        ? "Too many attempts. Wait a minute, then try again."
        : errorMessage(login.error, "Sign in failed. Please try again.")

  return (
    <div className="grid min-h-svh bg-background lg:grid-cols-[minmax(0,1.1fr)_minmax(440px,1fr)]">
      <aside className="relative hidden h-svh flex-col overflow-hidden bg-ink text-white lg:sticky lg:top-0 lg:flex">
        <div aria-hidden="true" className="h-1.5 w-full bg-[linear-gradient(90deg,var(--omx-red)_0_72%,#3a3936_72%_100%)]" />
        <div className="flex min-h-0 flex-1 flex-col gap-8 px-12 pb-8 pt-10 xl:px-16">
          <OmensaLogo className="h-16 w-auto shrink-0 self-start text-white" />
          <div className="max-w-xl shrink-0">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-bright">Omensa Invoicing</p>
            <h1 className="mt-3 text-[34px] font-extrabold leading-[1.15] tracking-tight xl:text-[40px]">
              Invoices and pro formas,
              <br />
              ready to print in seconds.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/65">
              Dealers in domestic and industrial plumbing materials. Every document numbered in one series, saved, and easy to find again.
            </p>
            <p className="mt-6 text-sm font-extrabold tracking-[0.14em]">
              PVC <span className="px-1 text-brand-bright">|</span> PPR <span className="px-1 text-brand-bright">|</span> HDPE <span className="px-1 text-brand-bright">|</span> STEEL
            </p>
          </div>

          <ul className="grid min-h-0 flex-1 grid-cols-3 grid-rows-3 gap-3" aria-label="Product range">
            {TILES.map((tile) => (
              <li key={tile.label} className={`group relative min-h-0 overflow-hidden rounded-2xl bg-white ${tile.className ?? ""}`}>
                <img src={tile.src} alt="" className="absolute inset-0 size-full object-contain p-3 transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute bottom-2 left-2 rounded-md bg-ink/85 px-2 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-white">{tile.label}</span>
              </li>
            ))}
          </ul>

          <div className="grid shrink-0 grid-cols-2 gap-6 border-t border-white/10 pt-5 text-[12.5px] leading-relaxed text-white/55">
            <p>
              <span className="mb-1 block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-brand-bright">Store</span>
              Store No. 1222, Opp. Richard Akwei Memorial School, Agbogbloshi Arena Road, Accra
            </p>
            <p>
              <span className="mb-1 block text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-brand-bright">Call us</span>
              0248800888 · 050 000 5488
            </p>
          </div>
        </div>
      </aside>

      <main className="flex flex-col items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <OmensaLogo className="mx-auto mb-10 h-16 w-auto text-ink dark:text-foreground lg:hidden" />
          <div className="mb-8">
            <span className="mb-5 flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
              <LockKeyhole className="size-5" aria-hidden="true" />
            </span>
            <h2 className="text-[26px] font-extrabold tracking-tight">Sign in</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">Use your Omensa staff account to make and find invoices.</p>
          </div>

          <form className="grid gap-5" onSubmit={submit} noValidate={false}>
            <Field label="Email">
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" required autoFocus placeholder="you@omensa.com" className="h-12" />
            </Field>
            <Field label="Password">
              <span className="relative block">
                <Input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required placeholder="Your password" className="h-12 pr-12" />
                <button
                  type="button"
                  onClick={() => setShowPassword((shown) => !shown)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-md text-subtle outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
                </button>
              </span>
            </Field>

            {error ? (
              <p role="alert" className="rounded-lg bg-brand-soft px-3.5 py-3 text-sm font-semibold text-brand-text">
                {error}
              </p>
            ) : null}

            <Button type="submit" size="lg" disabled={login.isPending} className="mt-1 w-full">
              {login.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-subtle">Accounts are created by an Omensa administrator. Ask them if you need access or a new password.</p>
        </div>
      </main>
    </div>
  )
}
