import { useState, type FormEvent } from "react"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { User } from "@/features/auth"
import { useCreateStaff, useUpdateStaff } from "../hooks"

/** Add someone (user omitted) or change their details. Signatures are set on the page itself. */
export function StaffDialog({ user, open, onOpenChange }: { user?: User; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">{open ? <StaffForm user={user} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  )
}

function StaffForm({ user, onDone }: { user?: User; onDone: () => void }) {
  const create = useCreateStaff()
  const update = useUpdateStaff(user?.id ?? "")
  const [name, setName] = useState(user?.name ?? "")
  const [email, setEmail] = useState(user?.email ?? "")
  const [phone, setPhone] = useState(user?.phone ?? "")
  const [role, setRole] = useState<User["role"]>(user?.role ?? "STAFF")
  const [canSignIn, setCanSignIn] = useState(user?.isActive ?? true)
  const [password, setPassword] = useState("")
  const [problem, setProblem] = useState<string | null>(null)
  const pending = create.isPending || update.isPending

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim()) return setProblem("Enter their name as it should print on signature lines.")
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setProblem("Enter a valid email; it's what they sign in with.")
    if ((!user || password) && password.length < 8) return setProblem(user ? "A new password needs at least 8 characters." : "Set a password of at least 8 characters.")
    setProblem(null)
    const details = { name: name.trim(), email: email.trim(), phone: phone.trim() || null, role, isActive: canSignIn }
    const done = () => {
      toast.success(user ? `${details.name} updated` : `${details.name} added`)
      onDone()
    }
    const failed = (error: unknown) => setProblem(errorMessage(error, "Those details couldn't be saved."))
    if (user) update.mutate({ ...details, ...(password ? { password } : {}) }, { onSuccess: done, onError: failed })
    else create.mutate({ ...details, password }, { onSuccess: done, onError: failed })
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div>
        <DialogTitle>{user ? `Edit ${user.name}` : "Add staff"}</DialogTitle>
        <DialogDescription className="mt-1">
          {user ? "Changes to their name show on every invoice that names them." : "Staff make and find invoices; admins also manage staff, signatures and settings."}
        </DialogDescription>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name, as printed" className="sm:col-span-2">
          <Input value={name} onChange={(event) => setName(event.target.value)} maxLength={100} autoFocus placeholder="e.g. Francis Mensah" />
        </Field>
        <Field label="Email (signs in with)">
          <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="off" />
        </Field>
        <Field label="Phone (optional)">
          <Input inputMode="tel" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} />
        </Field>
        <Field label="Role">
          <Select value={role} onValueChange={(value) => setRole(value as User["role"])}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="STAFF">Staff</SelectItem>
              <SelectItem value="ADMIN">Administrator</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field label={user ? "New password (optional)" : "Password"} hint="At least 8 characters.">
          <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" />
        </Field>
      </div>
      <label className="flex items-start gap-3 rounded-xl border border-border bg-muted px-4 py-3 text-sm">
        <input type="checkbox" checked={canSignIn} onChange={(event) => setCanSignIn(event.target.checked)} className="mt-0.5 size-4 accent-[#C10B0B]" />
        <span>
          <b className="block">Can sign in</b>
          <span className="text-muted-foreground">Off keeps them as a signatory only: their name and signature still print, but they can't open the app.</span>
        </span>
      </label>
      {problem ? (
        <p role="alert" className="rounded-lg bg-brand-soft px-3.5 py-2.5 text-sm font-semibold text-brand-text">
          {problem}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : user ? "Save changes" : "Add staff"}
        </Button>
      </div>
    </form>
  )
}
