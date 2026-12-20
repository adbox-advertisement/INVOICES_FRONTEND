import { Pencil, UserPlus } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { PageLoading } from "@/components/feedback/PageLoading"
import { PageHeader } from "@/components/layout/PageHeader"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useCurrentUser, type User } from "@/features/auth"
import { useSettings, useUpdateSettings } from "@/features/settings"
import { SignatureSlot } from "../components/SignatureSlot"
import { StaffDialog } from "../components/StaffDialog"
import { useStaff } from "../hooks"

const NOBODY = "nobody"

export function StaffPage() {
  const me = useCurrentUser()
  const isAdmin = me.data?.role === "ADMIN"
  const staff = useStaff(isAdmin)
  const settings = useSettings()
  const updateSettings = useUpdateSettings()
  const [editing, setEditing] = useState<User | "new" | null>(null)

  useEffect(() => {
    document.title = "Staff & signatures | Omensa Invoicing"
  }, [])

  if (me.isError) return <div className="px-4 py-10 sm:px-6 lg:px-8"><ErrorPanel error={me.error} onRetry={() => void me.refetch()} /></div>
  if (!me.data) return <PageLoading />

  // Staff manage only their own signature; the rest is for admins.
  if (!isAdmin) {
    return (
      <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <PageHeader eyebrow="Account" title="Your signature" description="It prints above your name on the invoices you prepare and the receipts you issue." />
        <Card className="max-w-md p-5">
          <SignatureSlot user={me.data} line="Prepared by" />
        </Card>
      </div>
    )
  }

  const authoriserId = settings.data?.defaultAuthorisedBy?.id ?? null

  return (
    <div className="grid gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        eyebrow="Admin"
        title="Staff & signatures"
        description="Signatures print above the Prepared by and Authorised by lines of invoices, and Received by on receipts. They're saved with each person's account, so they print wherever the app is opened."
        actions={
          <Button onClick={() => setEditing("new")}>
            <UserPlus aria-hidden="true" /> Add staff
          </Button>
        }
      />

      <Card className="grid gap-5 p-5 sm:grid-cols-2 sm:p-6">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-text">Prepared by</p>
          <p className="mt-1.5 text-sm font-bold">Whoever makes the invoice</p>
          <p className="mt-1 text-sm text-muted-foreground">Their name and signature print automatically. It can be changed on the invoice.</p>
        </div>
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-brand-text">Authorised by, on new invoices</p>
          <Select
            value={authoriserId ?? NOBODY}
            disabled={!settings.data || !staff.data || updateSettings.isPending}
            onValueChange={(value) =>
              updateSettings.mutate(
                { defaultAuthorisedById: value === NOBODY ? null : value },
                {
                  onSuccess: (next) => toast.success(next.defaultAuthorisedBy ? `${next.defaultAuthorisedBy.name} now authorises new invoices` : "New invoices start with no authoriser"),
                  onError: (error) => toast.error(errorMessage(error)),
                },
              )
            }
          >
            <SelectTrigger className="mt-1.5 max-w-xs" aria-label="Authorised by on new invoices">
              <SelectValue placeholder="Loading…" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NOBODY}>Nobody (left blank)</SelectItem>
              {(staff.data ?? []).map((user) => (
                <SelectItem key={user.id} value={user.id}>
                  {user.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="mt-1.5 text-sm text-muted-foreground">Invoices already saved keep who authorised them.</p>
        </div>
      </Card>

      {staff.isError ? (
        <ErrorPanel error={staff.error} onRetry={() => void staff.refetch()} />
      ) : !staff.data ? (
        <PageLoading />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {staff.data.map((user) => {
            const authorises = user.id === authoriserId
            return (
              <li key={user.id}>
                <Card className="flex h-full flex-col gap-4 p-5">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-extrabold">
                        {user.name}
                        {user.id === me.data?.id ? <span className="ml-1.5 text-xs font-semibold text-subtle">(you)</span> : null}
                      </p>
                      <p className="truncate text-sm text-muted-foreground">{user.email}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Badge tone={user.role === "ADMIN" ? "ink" : "plain"}>{user.role === "ADMIN" ? "Administrator" : "Staff"}</Badge>
                        {authorises ? <Badge tone="brand">Authorises new invoices</Badge> : null}
                        {!user.isActive ? <Badge tone="warn">Signatory only · can't sign in</Badge> : null}
                      </div>
                    </div>
                    <Button variant="ghost" size="icon-sm" aria-label={`Edit ${user.name}`} onClick={() => setEditing(user)}>
                      <Pencil aria-hidden="true" />
                    </Button>
                  </div>
                  <div className="mt-auto">
                    <SignatureSlot user={user} line={authorises ? "Authorised by" : "Prepared by"} />
                  </div>
                </Card>
              </li>
            )
          })}
        </ul>
      )}

      <StaffDialog user={editing && editing !== "new" ? editing : undefined} open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} />
    </div>
  )
}

function Badge({ tone, children }: { tone: "ink" | "plain" | "brand" | "warn"; children: string }) {
  const style = {
    ink: "bg-ink text-white dark:bg-foreground/15 dark:text-foreground",
    plain: "bg-muted text-muted-foreground",
    brand: "bg-brand-soft text-brand-text",
    warn: "bg-warning-soft text-warning",
  }[tone]
  return <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.06em] ${style}`}>{children}</span>
}
