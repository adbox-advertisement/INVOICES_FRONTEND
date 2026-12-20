import { HandCoins, Printer } from "lucide-react"
import { useState, type FormEvent } from "react"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { errorMessage } from "@/api/errors"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input, Textarea } from "@/components/ui/input"
import { today } from "@/lib/dates"
import { cedisToPesewas, formatGHS } from "@/lib/money"
import { cn } from "@/lib/utils"
import { APP_ROUTES } from "@/routes/paths"
import { useCreateReceipt } from "../hooks"
import { METHOD_LABEL, METHODS, REFERENCE_LABEL } from "../lib"
import type { PaymentMethod } from "../types"

interface PayableInvoice {
  id: string
  numberFormatted: string
  billTo: { name: string }
  totalPesewas: number
  receivedPesewas: number
  balancePesewas: number
}

/** Receive money against an invoice: issues an official receipt, then opens it. */
export function RecordPaymentDialog({ invoice, open, onOpenChange }: { invoice: PayableInvoice; open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        {/* Remounted each time it opens, so it starts from the current balance. */}
        {open ? <PaymentForm invoice={invoice} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function PaymentForm({ invoice, onDone }: { invoice: PayableInvoice; onDone: () => void }) {
  const navigate = useNavigate()
  const create = useCreateReceipt()
  const [amount, setAmount] = useState(String(invoice.balancePesewas / 100))
  const [method, setMethod] = useState<PaymentMethod>("CASH")
  const [reference, setReference] = useState("")
  const [receivedOn, setReceivedOn] = useState(today())
  const [notes, setNotes] = useState("")
  const [problem, setProblem] = useState<string | null>(null)

  const pesewas = cedisToPesewas(amount)
  const decimals = (amount.split(".")[1] ?? "").length
  const after = invoice.balancePesewas - pesewas
  const referenceLabel = REFERENCE_LABEL[method]

  const submit = (thenPrint: boolean) => (event?: FormEvent) => {
    event?.preventDefault()
    if (create.isPending) return
    if (!(pesewas > 0) || decimals > 2) return setProblem("Enter the amount received, in cedis (up to 2 decimals).")
    if (pesewas > invoice.balancePesewas) return setProblem(`That's more than the balance of ${formatGHS(invoice.balancePesewas)}.`)
    if (!receivedOn) return setProblem("Choose the date the money came in.")
    setProblem(null)
    create.mutate(
      { invoiceId: invoice.id, amountPesewas: pesewas, method, reference: referenceLabel ? reference.trim() || null : null, receivedOn, notes: notes.trim() || null },
      {
        onSuccess: (receipt) => {
          toast.success(`Receipt ${receipt.numberFormatted} issued`, {
            description: receipt.balanceAfterPesewas ? `${formatGHS(receipt.balanceAfterPesewas)} still to pay on invoice ${invoice.numberFormatted}.` : `Invoice ${invoice.numberFormatted} is paid in full.`,
          })
          onDone()
          navigate(`${APP_ROUTES.receipt(receipt.id)}${thenPrint ? "?print=1" : ""}`)
        },
        onError: (error) => setProblem(errorMessage(error, "The receipt couldn't be issued.")),
      },
    )
  }

  return (
    <form onSubmit={submit(false)} className="grid gap-5">
      <div>
        <DialogTitle>Record a payment</DialogTitle>
        <DialogDescription className="mt-1">
          For invoice <b className="text-foreground">{invoice.numberFormatted}</b>, billed to <b className="text-foreground">{invoice.billTo.name}</b>. An official receipt is issued with the next receipt number.
        </DialogDescription>
      </div>

      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-border bg-border text-sm tabular-nums">
        {[
          ["Invoice total", formatGHS(invoice.totalPesewas)],
          ["Received", formatGHS(invoice.receivedPesewas)],
          ["Balance", formatGHS(invoice.balancePesewas)],
        ].map(([term, value]) => (
          <div key={term} className="bg-muted px-3 py-2.5">
            <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-subtle">{term}</dt>
            <dd className={cn("mt-0.5 font-extrabold", term === "Balance" && "text-brand-text")}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-3 sm:grid-cols-[1.2fr_1fr]">
        <Field label="Amount received (GH₵)" hint={pesewas > 0 && after >= 0 ? (after ? `Leaves ${formatGHS(after)} to pay` : "Pays the invoice in full") : undefined}>
          <Input
            inputMode="decimal"
            autoFocus
            value={amount}
            onChange={(event) => setAmount(event.target.value.replace(/[^\d.]/g, ""))}
            aria-invalid={problem && !(pesewas > 0 && pesewas <= invoice.balancePesewas) ? true : undefined}
            className="h-11 text-base font-extrabold tabular-nums"
          />
        </Field>
        <Field label="Date received">
          <Input type="date" value={receivedOn} max={today()} onChange={(event) => setReceivedOn(event.target.value)} className="h-11" />
        </Field>
      </div>
      {pesewas !== invoice.balancePesewas ? (
        <button type="button" onClick={() => setAmount(String(invoice.balancePesewas / 100))} className="-mt-3 justify-self-start text-xs font-bold text-brand-text underline-offset-2 hover:underline">
          Use the full balance, {formatGHS(invoice.balancePesewas)}
        </button>
      ) : null}

      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-xs font-semibold text-muted-foreground">Paid by</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {METHODS.map((option) => (
            <label
              key={option}
              className={cn(
                "flex h-10 cursor-pointer items-center justify-center rounded-lg border text-[13px] font-bold transition-colors has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/30",
                method === option ? "border-brand bg-brand-soft text-brand-text" : "border-input bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <input type="radio" name="method" value={option} checked={method === option} onChange={() => setMethod(option)} className="sr-only" />
              {METHOD_LABEL[option]}
            </label>
          ))}
        </div>
      </fieldset>

      {referenceLabel ? (
        <Field label={`${referenceLabel} (optional)`}>
          <Input value={reference} maxLength={100} autoComplete="off" onChange={(event) => setReference(event.target.value)} />
        </Field>
      ) : null}

      <Field label="Notes (optional)" hint="Printed under “Being payment for”.">
        <Textarea rows={2} value={notes} maxLength={300} onChange={(event) => setNotes(event.target.value)} className="min-h-[56px]" placeholder="e.g. Deposit before delivery" />
      </Field>

      {problem ? (
        <p role="alert" className="rounded-lg bg-brand-soft px-3.5 py-2.5 text-sm font-semibold text-brand-text">
          {problem}
        </p>
      ) : null}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" disabled={create.isPending} onClick={submit(true)}>
          <Printer aria-hidden="true" /> Issue &amp; print
        </Button>
        <Button type="submit" disabled={create.isPending}>
          <HandCoins aria-hidden="true" />
          {create.isPending ? "Issuing…" : "Issue receipt"}
        </Button>
      </div>
    </form>
  )
}
