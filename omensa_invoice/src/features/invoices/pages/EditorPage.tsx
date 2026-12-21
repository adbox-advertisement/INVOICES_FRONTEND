import { ArrowLeft, Eye, PencilLine, Printer, Save } from "lucide-react"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link, useBlocker, useNavigate, useParams, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { ErrorPanel } from "@/components/feedback/ErrorPanel"
import { PageLoading } from "@/components/feedback/PageLoading"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useCurrentUser } from "@/features/auth"
import { useDebounced } from "@/features/catalogue"
import { useSettings, type CompanySettings } from "@/features/settings"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import { InvoiceDocument } from "../document/InvoiceDocument"
import { DocumentCard, ItemsCard, PartiesCard, SignOffCard, TotalsCard } from "../components/EditorCards"
import { useCreateInvoice, useInvoice, useNextNumber, useUpdateInvoice } from "../hooks"
import { blankDraft, draftFromInvoice, draftFromSource, draftToDocument, draftToInput, validateDraft, type Draft } from "../lib/draft"
import { padNumber, TYPE_LABEL } from "../lib/labels"
import { useSignature } from "@/features/staff"
import type { Invoice, InvoiceType } from "../types"

/** /invoices/new?type=INVOICE|PROFORMA[&from=<id>]: a blank form, or a copy of another document. */
export function NewInvoicePage() {
  const [params] = useSearchParams()
  const fromId = params.get("from") ?? undefined
  const settings = useSettings()
  const user = useCurrentUser()
  const source = useInvoice(fromId)
  const typeParam = params.get("type")
  const type: InvoiceType = typeParam === "PROFORMA" ? "PROFORMA" : typeParam === "INVOICE" ? "INVOICE" : (source.data?.type ?? "INVOICE")

  const failed = settings.error ?? user.error ?? source.error
  if (failed) return <LoadError error={failed} />
  if (!settings.data || !user.data || (fromId && !source.data)) return <PageLoading />

  const base = blankDraft({ type, me: user.data, defaultAuthoriser: settings.data.defaultAuthorisedBy, chargeVat: settings.data.chargeVatByDefault, taxes: settings.data.taxes })
  const initial = source.data ? draftFromSource(source.data, base, type) : base
  // Keyed so switching between "new invoice" and "new pro forma" in the sidebar starts afresh.
  return <InvoiceEditor key={`${type}-${fromId ?? "blank"}`} initial={initial} settings={settings.data} source={source.data} />
}

/** /invoices/:id/edit */
export function EditInvoicePage() {
  const { id = "" } = useParams()
  const invoice = useInvoice(id)
  const settings = useSettings()
  const failed = invoice.error ?? settings.error
  if (failed) return <LoadError error={failed} />
  if (!invoice.data || !settings.data) return <PageLoading />
  if (invoice.data.status === "VOID") {
    return (
      <div className="px-4 py-10 sm:px-6 lg:px-8">
        <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <h1 className="text-lg font-extrabold">A void document can't be edited</h1>
          <p className="text-sm text-muted-foreground">Duplicate it instead to make a new one with the same lines.</p>
          <Button variant="outline" asChild>
            <Link to={APP_ROUTES.invoice(id)}>Back to it</Link>
          </Button>
        </Card>
      </div>
    )
  }
  return <InvoiceEditor key={invoice.data.updatedAt} initial={draftFromInvoice(invoice.data, settings.data.taxes)} settings={settings.data} existing={invoice.data} />
}

function LoadError({ error }: { error: unknown }) {
  return (
    <div className="px-4 py-10 sm:px-6 lg:px-8">
      <ErrorPanel error={error} onRetry={() => window.location.reload()} />
    </div>
  )
}

function InvoiceEditor({ initial, settings, existing, source }: { initial: Draft; settings: CompanySettings; existing?: Invoice; source?: Invoice }) {
  const navigate = useNavigate()
  // The parent rebuilds `initial` on every render; the first one is what "unsaved" compares with.
  const [baseline] = useState(initial)
  const [draft, setDraft] = useState(baseline)
  const [view, setView] = useState<"edit" | "preview">("edit")
  const [problemField, setProblemField] = useState<string | null>(null)
  const savedRef = useRef(false)

  // The number field: left blank, the save takes the next number; typed, one already used moves to the next free one.
  const typedText = draft.number.trim()
  const typed = /^\d{1,7}$/.test(typedText) && Number(typedText) >= 1 ? Number(typedText) : undefined
  // A number typed by hand, unless it's the document's own: what to ask the server about.
  const changedTo = typed !== undefined && typed !== existing?.number ? typed : undefined
  const asking = useDebounced(changedTo, 300)
  const nextNumber = useNextNumber({ enabled: !existing || asking !== undefined, typed: asking, invoiceId: existing?.id })
  // Only an answer about what the field holds now, not what it held a keystroke ago.
  const numberInfo = asking === changedTo ? nextNumber.data : undefined
  const numberTaken = changedTo !== undefined && numberInfo && numberInfo.number !== changedTo ? { typed: padNumber(changedTo), savesAs: numberInfo.numberFormatted } : undefined
  const numberPreview = changedTo !== undefined ? (numberInfo?.numberFormatted ?? padNumber(changedTo)) : (existing?.numberFormatted ?? numberInfo?.numberFormatted ?? "…")

  const create = useCreateInvoice()
  const update = useUpdateInvoice(existing?.id ?? "")
  const saving = create.isPending || update.isPending

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(baseline), [draft, baseline])
  // Don't ask for a signature you know isn't there (your own, when you haven't uploaded one).
  const me = useCurrentUser().data
  const signatureOf = (id: string | null) => (id && !(me && id === me.id && !me.hasSignature) ? id : null)
  const prepared = useSignature(signatureOf(draft.prepared.id))
  const authorised = useSignature(signatureOf(draft.authorised.id))

  const change = useCallback((recipe: (current: Draft) => Draft) => {
    setDraft(recipe)
    setProblemField(null)
  }, [])

  const doc = useMemo(() => {
    const result = draftToDocument(draft, {
      numberPreview,
      status: existing ? existing.status : draft.status,
      taxLabel: existing?.taxLabel ?? settings.taxLabel,
      validityDays: settings.proformaValidityDays,
      signatures: { prepared: prepared.data ?? null, authorised: authorised.data ?? null },
    })
    // The server keeps a pro forma's "valid until" while its date is unchanged.
    if (existing?.type === "PROFORMA" && draft.type === "PROFORMA" && draft.issueDate === existing.issueDate) result.validUntil = existing.validUntil
    return result
  }, [draft, existing, numberPreview, settings, prepared.data, authorised.data])

  const kind = TYPE_LABEL[draft.type].toLowerCase()
  const title = existing ? `Edit ${TYPE_LABEL[existing.type].toLowerCase()} ${existing.numberFormatted}` : source ? `New ${kind} from ${source.numberFormatted}` : `New ${kind}`

  useEffect(() => {
    document.title = `${title} | Omensa Invoicing`
  }, [title])

  // Unsaved work is never lost to a stray click or a closed tab.
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !savedRef.current && currentLocation.pathname + currentLocation.search !== nextLocation.pathname + nextLocation.search)
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const save = useCallback(
    (thenPrint: boolean) => {
      if (saving) return
      const problem = validateDraft(draft)
      if (problem) {
        toast.error(problem.message)
        setView("edit")
        setProblemField(problem.field)
        requestAnimationFrame(() => document.getElementById(problem.field)?.focus())
        return
      }
      const done = (saved: Invoice) => {
        savedRef.current = true
        const saidSaved = `${TYPE_LABEL[saved.type]} ${saved.numberFormatted} saved`
        // The server moves a typed number that's already used to the next free one; say so.
        if (changedTo !== undefined && saved.number !== changedTo) {
          toast.success(saidSaved, { description: `No. ${padNumber(changedTo)} was already used, so it got the next free number.` })
        } else {
          toast.success(saidSaved)
        }
        navigate(`${APP_ROUTES.invoice(saved.id)}${thenPrint ? "?print=1" : ""}`, { replace: Boolean(existing) })
      }
      const failed = (error: unknown) => toast.error(errorMessage(error, "The document couldn't be saved."))
      if (existing) update.mutate(draftToInput(draft, { kind: "edit", number: existing.number }), { onSuccess: done, onError: failed })
      else create.mutate(draftToInput(draft, { kind: "create" }), { onSuccess: done, onError: failed })
    },
    [changedTo, create, draft, existing, navigate, saving, update],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault()
        save(false)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [save])

  const backTo = existing ? APP_ROUTES.invoice(existing.id) : APP_ROUTES.history

  return (
    <div className="flex min-h-[calc(100svh-3.5rem)] flex-col lg:min-h-svh">
      <div className="sticky top-14 z-20 flex items-center gap-1.5 border-b border-border bg-card/95 px-2.5 py-2.5 backdrop-blur sm:gap-4 sm:px-6 sm:py-3 lg:top-0 lg:px-8">
        <Link to={backTo} aria-label="Back" className="flex size-9 shrink-0 sm:size-10 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30 sm:-ml-2">
          <ArrowLeft className="size-[18px]" aria-hidden="true" />
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[15px] font-extrabold tracking-tight sm:text-lg">{title}</h1>
          <p className={cn("flex items-center gap-1.5 truncate text-xs font-bold", dirty ? "text-warning" : existing ? "text-success" : "text-subtle")} role="status">
            <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
            {!existing ? (dirty ? "Not saved yet" : "New · not saved") : dirty ? "Unsaved changes" : "Saved"}
          </p>
        </div>
        <div role="group" aria-label="View" className="hidden rounded-lg border border-border bg-muted p-0.5 sm:inline-flex xl:hidden">
          {(["edit", "preview"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={cn("flex h-9 items-center gap-1.5 rounded-md px-3 text-[13px] font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/30", view === option ? "bg-card text-foreground shadow-card" : "text-muted-foreground")}
            >
              {option === "edit" ? <PencilLine className="size-3.5" aria-hidden="true" /> : <Eye className="size-3.5" aria-hidden="true" />}
              {option === "edit" ? "Edit" : "Preview"}
            </button>
          ))}
        </div>
        {/* Phones: one button switches between the form and the preview. */}
        <Button
          variant="outline"
          size="icon"
          className="shrink-0 max-sm:size-10 sm:hidden"
          aria-label={view === "edit" ? "Show preview" : "Back to editing"}
          onClick={() => setView(view === "edit" ? "preview" : "edit")}
        >
          {view === "edit" ? <Eye aria-hidden="true" /> : <PencilLine aria-hidden="true" />}
        </Button>
        <Button variant="outline" onClick={() => save(true)} disabled={saving} title="Save, then print or save as PDF" aria-label="Save and print" className="shrink-0 max-sm:size-10 max-sm:px-0">
          <Printer aria-hidden="true" />
          <span className="max-sm:hidden">Save &amp; print</span>
        </Button>
        <Button onClick={() => save(false)} disabled={saving} title="Save (Ctrl/Cmd + S)" className="shrink-0 max-sm:h-10 max-sm:px-3">
          <Save aria-hidden="true" />
          {saving ? "Saving…" : "Save"}
        </Button>
      </div>

      <div className="grid flex-1 xl:grid-cols-[minmax(620px,1.35fr)_minmax(0,1fr)]">
        <form
          aria-label="Document details"
          onSubmit={(event) => {
            event.preventDefault()
            save(false)
          }}
          className={cn("mx-auto grid w-full max-w-3xl content-start gap-4 border-border bg-background px-4 py-5 sm:px-6 xl:max-w-none xl:border-r xl:px-5", view === "preview" && "max-xl:hidden")}
        >
          <DocumentCard
            draft={draft}
            change={change}
            existing={existing}
            nextNumber={!existing && changedTo === undefined ? numberInfo?.numberFormatted : undefined}
            numberTaken={numberTaken}
            validityDays={settings.proformaValidityDays}
            problemField={problemField}
          />
          <PartiesCard draft={draft} change={change} problemField={problemField} />
          <ItemsCard draft={draft} change={change} problemField={problemField} />
          <TotalsCard draft={draft} change={change} taxLabel={existing?.taxLabel ?? settings.taxLabel} problemField={problemField} />
          <SignOffCard draft={draft} change={change} />
          <button type="submit" hidden />
        </form>

        <section aria-label="Preview" className={cn("bg-[#E6E4E1] px-4 py-6 dark:bg-[#0C0B0B] sm:px-8", view === "edit" && "max-xl:hidden")}>
          <div className="xl:sticky xl:top-24">
            <p className="mb-3 text-center text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#6b6863] dark:text-subtle">Live preview · prints exactly like this</p>
            <InvoiceDocument doc={doc} settings={settings} className="mx-auto max-w-[820px]" />
          </div>
        </section>
      </div>

      <Dialog open={blocker.state === "blocked"} onOpenChange={(open) => !open && blocker.reset?.()}>
        <DialogContent>
          <DialogTitle>Leave without saving?</DialogTitle>
          <DialogDescription>Your changes to this {kind} haven't been saved. They'll be lost if you leave now.</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => blocker.reset?.()}>
              Keep editing
            </Button>
            <Button variant="destructive" onClick={() => blocker.proceed?.()}>
              Discard changes
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
