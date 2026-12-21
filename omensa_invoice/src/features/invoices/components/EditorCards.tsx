import { Plus, X } from "lucide-react"
import { Fragment, type KeyboardEvent, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Field, SectionLabel } from "@/components/ui/field"
import { Input, Textarea } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useCustomerSuggestions, type Product } from "@/features/catalogue"
import { addDays, formatDate } from "@/lib/dates"
import { formatCedis, formatGHS, formatQuantity, cedisToPesewas, lineAmount } from "@/lib/money"
import { cn } from "@/lib/utils"
import { draftTotals, filledItems, newItem, renameSignatory, type Draft, type DraftItem } from "../lib/draft"
import type { Invoice } from "../types"
import { ItemDescriptionField } from "./ItemDescriptionField"

type Change = (recipe: (current: Draft) => Draft) => void

function EditorCard({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <Card className="p-4 shadow-[0_1px_2px_rgb(0_0_0/0.03)] sm:p-5">
      <div className="mb-3.5 flex items-baseline justify-between gap-3">
        <SectionLabel>{title}</SectionLabel>
        {aside ? <span className="text-xs font-semibold text-subtle">{aside}</span> : null}
      </div>
      <div className="grid gap-3">{children}</div>
    </Card>
  )
}

const invalid = (problemField: string | null, id: string) => (problemField === id ? true : undefined)

/** `numberTaken` is set when the typed number is already used: what it will be saved as instead. */
export function DocumentCard({ draft, change, existing, nextNumber, numberTaken, validityDays, problemField }: { draft: Draft; change: Change; existing?: Invoice; nextNumber?: string; numberTaken?: { typed: string; savesAs: string }; validityDays: number; problemField: string | null }) {
  const numberHint = numberTaken ? (
    <span className="font-semibold text-warning" role="status">
      {numberTaken.typed} is taken · saves as {numberTaken.savesAs}
    </span>
  ) : existing ? undefined : draft.number ? (
    "Typed by hand · a used number moves to the next free one"
  ) : (
    "Given on save"
  )
  return (
    <EditorCard title="Document">
      <div role="group" aria-label="Document type" className="grid grid-cols-2 rounded-xl border border-border bg-muted p-1">
        {(["INVOICE", "PROFORMA"] as const).map((type) => (
          <button
            key={type}
            type="button"
            aria-pressed={draft.type === type}
            onClick={() => change((d) => ({ ...d, type }))}
            className={cn(
              "h-9 rounded-lg text-[13px] font-extrabold outline-none transition-colors max-sm:h-10 focus-visible:ring-3 focus-visible:ring-ring/30",
              draft.type === type ? "bg-card text-brand-text shadow-card" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {type === "INVOICE" ? "Invoice" : "Pro Forma Invoice"}
          </button>
        ))}
      </div>
      <div className={cn("grid gap-3 max-[419px]:grid-cols-1", existing ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-[1.1fr_1.2fr_1fr]")}>
        <Field label="Number" hint={numberHint} className={existing ? undefined : "min-[420px]:max-sm:col-span-2"}>
          <Input
            id="doc-number"
            inputMode="numeric"
            autoComplete="off"
            value={draft.number}
            placeholder={nextNumber ? `${nextNumber} (next)` : "Automatic"}
            aria-invalid={invalid(problemField, "doc-number")}
            onChange={(event) => change((d) => ({ ...d, number: event.target.value.replace(/[^\d]/g, "") }))}
            className="tabular-nums"
          />
        </Field>
        <Field label="Date" hint={draft.type === "PROFORMA" && draft.issueDate ? `Valid until ${formatDate(addDays(draft.issueDate, validityDays))}` : undefined}>
          <Input id="doc-date" type="date" value={draft.issueDate} required aria-invalid={invalid(problemField, "doc-date")} onChange={(event) => change((d) => ({ ...d, issueDate: event.target.value }))} />
        </Field>
        {existing ? null : (
          <Field label="Status">
            <Select value={draft.status} onValueChange={(status) => change((d) => ({ ...d, status: status as Draft["status"] }))}>
              <SelectTrigger aria-label="Status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="UNPAID">Unpaid</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        )}
      </div>
    </EditorCard>
  )
}

export function PartiesCard({ draft, change, problemField }: { draft: Draft; change: Change; problemField: string | null }) {
  const suggestions = useCustomerSuggestions(draft.customer.name)
  const customers = suggestions.data ?? []

  const setName = (name: string) =>
    change((d) => {
      const match = customers.find((customer) => customer.name.trim().toLowerCase() === name.trim().toLowerCase())
      if (match) {
        // A known customer: link them, and fill in their details if none are typed yet.
        const empty = !d.customer.phone.trim() && !d.customer.address.trim()
        return { ...d, customer: { id: match.id, name, phone: empty ? (match.phone ?? "") : d.customer.phone, address: empty ? (match.address ?? "") : d.customer.address } }
      }
      return { ...d, customer: { ...d.customer, id: undefined, name } }
    })

  return (
    <EditorCard title="Billed to" aside={draft.customer.id ? "Saved customer" : draft.customer.name.trim() ? "New customer" : undefined}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Customer name">
          <Input id="customer-name" list="omx-customers" autoComplete="off" value={draft.customer.name} placeholder="e.g. Ghana Water Company Limited" aria-invalid={invalid(problemField, "customer-name")} onChange={(event) => setName(event.target.value)} />
          <datalist id="omx-customers">
            {customers.map((customer) => (
              <option key={customer.id} value={customer.name}>
                {[customer.phone, `${customer.invoiceCount} document${customer.invoiceCount === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}
              </option>
            ))}
          </datalist>
        </Field>
        <Field label="Contact number">
          <Input inputMode="tel" autoComplete="off" value={draft.customer.phone} placeholder="Optional" onChange={(event) => change((d) => ({ ...d, customer: { ...d.customer, phone: event.target.value } }))} />
        </Field>
      </div>
      <Field label="Address">
        <Textarea rows={2} value={draft.customer.address} placeholder="Optional" onChange={(event) => change((d) => ({ ...d, customer: { ...d.customer, address: event.target.value } }))} className="min-h-[60px]" />
      </Field>
    </EditorCard>
  )
}

export function ItemsCard({ draft, change, problemField }: { draft: Draft; change: Change; problemField: string | null }) {
  const count = filledItems(draft).length

  const setItem = (key: string, patch: Partial<DraftItem>) =>
    change((d) => ({ ...d, items: d.items.map((item) => (item.key === key ? { ...item, ...patch } : item)) }))

  // Picking a catalogue product fills in the last price it was sold at, if no price is typed yet.
  const pickProduct = (item: DraftItem, product: Product) =>
    setItem(item.key, { description: product.name, price: !item.price && product.unitPricePesewas ? String(product.unitPricePesewas / 100) : item.price })

  const addItem = () => {
    const item = newItem()
    change((d) => ({ ...d, items: [...d.items, item] }))
    requestAnimationFrame(() => document.getElementById(`item-desc-${item.key}`)?.focus())
  }

  const removeItem = (key: string) => change((d) => ({ ...d, items: d.items.length > 1 ? d.items.filter((item) => item.key !== key) : [newItem()] }))

  // Enter moves down the list, adding a line at the end, as the paper book fills.
  const nextLine = (index: number) => {
    const next = draft.items[index + 1]
    if (next) document.getElementById(`item-desc-${next.key}`)?.focus()
    else addItem()
  }
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key !== "Enter") return
    event.preventDefault()
    nextLine(index)
  }

  const mobileLabel = "text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-subtle sm:hidden"

  return (
    <EditorCard title="Items" aside={`${count} item${count === 1 ? "" : "s"}`}>
      <div aria-hidden="true" className="grid grid-cols-[minmax(0,1fr)_56px_84px_92px_28px] gap-1.5 px-0.5 text-[10.5px] font-extrabold uppercase tracking-[0.08em] text-subtle max-sm:hidden">
        <span>Description</span>
        <span className="text-right">Qty</span>
        <span className="text-right">Unit price</span>
        <span className="text-right">Amount</span>
        <span />
      </div>
      <ol className="grid gap-2 max-sm:gap-3">
        {draft.items.map((item, index) => {
          const amount = lineAmount(parseFloat(item.quantity) || 0, cedisToPesewas(item.price))
          return (
            <li
              key={item.key}
              className="grid grid-cols-[minmax(0,1fr)_56px_84px_92px_28px] items-start gap-1.5 max-sm:gap-x-2 max-sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.1fr)_minmax(0,1.1fr)_auto] max-sm:gap-y-2.5 max-sm:rounded-xl max-sm:border max-sm:border-border max-sm:bg-muted/40 max-sm:p-3"
            >
              <ItemDescriptionField
                id={`item-desc-${item.key}`}
                value={item.description}
                label={`Item ${index + 1} description`}
                invalid={invalid(problemField, `item-desc-${item.key}`)}
                onChange={(description) => setItem(item.key, { description })}
                onPick={(product) => pickProduct(item, product)}
                onEnter={() => nextLine(index)}
                className="max-sm:col-span-3 max-sm:row-start-1"
              />
              <label className="grid gap-1 max-sm:row-start-2">
                <span className={mobileLabel}>Qty</span>
                <Input
                  id={`item-qty-${item.key}`}
                  inputMode="decimal"
                  value={item.quantity}
                  aria-label={`Item ${index + 1} quantity`}
                  aria-invalid={invalid(problemField, `item-qty-${item.key}`)}
                  onChange={(event) => setItem(item.key, { quantity: event.target.value.replace(/[^\d.]/g, "") })}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className="h-9 px-2 text-right tabular-nums max-sm:h-11"
                />
              </label>
              <label className="grid gap-1 max-sm:row-start-2">
                <span className={mobileLabel}>Unit price</span>
                <Input
                  id={`item-price-${item.key}`}
                  inputMode="decimal"
                  value={item.price}
                  placeholder="0.00"
                  aria-label={`Item ${index + 1} unit price in cedis`}
                  aria-invalid={invalid(problemField, `item-price-${item.key}`)}
                  onChange={(event) => setItem(item.key, { price: event.target.value.replace(/[^\d.]/g, "") })}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className="h-9 px-2 text-right tabular-nums max-sm:h-11"
                />
              </label>
              <div className="grid gap-1 text-right max-sm:col-span-2 max-sm:row-start-2">
                <span className={mobileLabel}>Amount</span>
                <output aria-label={`Item ${index + 1} amount`} className="truncate text-[13px] font-extrabold leading-9 tabular-nums max-sm:text-[15px] max-sm:leading-11">
                  {formatCedis(amount)}
                </output>
              </div>
              <button
                type="button"
                onClick={() => removeItem(item.key)}
                aria-label={`Remove item ${index + 1}`}
                className="mt-1 flex size-7 items-center justify-center rounded-md text-subtle outline-none hover:bg-brand-soft hover:text-brand-text focus-visible:ring-3 focus-visible:ring-ring/30 max-sm:col-start-4 max-sm:row-start-1 max-sm:mt-0 max-sm:size-11"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ol>
      <Button variant="outline" onClick={addItem} className="w-full border-dashed text-muted-foreground max-sm:h-11">
        <Plus aria-hidden="true" /> Add item
      </Button>
    </EditorCard>
  )
}

export function TotalsCard({ draft, change, taxLabel, problemField }: { draft: Draft; change: Change; taxLabel: string; problemField: string | null }) {
  const totals = draftTotals(draft)
  const rates = draft.taxes.map((tax) => `${tax.name} ${formatQuantity(tax.ratePercent)}%`).join(" + ")
  return (
    <EditorCard title="Totals">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Discount (GH₵)">
          <Input id="doc-discount" inputMode="decimal" value={draft.discount} placeholder="0.00" aria-invalid={invalid(problemField, "doc-discount")} onChange={(event) => change((d) => ({ ...d, discount: event.target.value.replace(/[^\d.]/g, "") }))} className="tabular-nums" />
        </Field>
        <Field label="VAT" hint={draft.taxes.length ? rates : "No taxes are set up"}>
          <button
            id="doc-vat"
            type="button"
            role="switch"
            aria-checked={draft.chargeVat}
            disabled={!draft.taxes.length}
            onClick={() => change((d) => ({ ...d, chargeVat: !d.chargeVat }))}
            className="flex h-10 items-center gap-2.5 rounded-lg border border-input bg-card px-3 text-left text-sm font-semibold outline-none transition-[border-color,box-shadow] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/15 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <span aria-hidden="true" className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", draft.chargeVat ? "bg-brand" : "bg-border")}>
              <span className={cn("absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform", draft.chargeVat && "translate-x-4")} />
            </span>
            {draft.chargeVat ? "Charge VAT" : "No VAT"}
          </button>
        </Field>
      </div>
      <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 border-t border-border pt-3 text-sm tabular-nums">
        <dt className="font-semibold text-muted-foreground">Subtotal</dt>
        <dd className="text-right font-bold">{formatCedis(totals.subtotal)}</dd>
        {totals.discount ? (
          <>
            <dt className="font-semibold text-muted-foreground">Discount</dt>
            <dd className="text-right font-bold">− {formatCedis(totals.discount)}</dd>
          </>
        ) : null}
        {totals.taxes.length ? (
          <>
            <dt className="font-semibold text-muted-foreground">Total excluding tax</dt>
            <dd className="text-right font-bold">{formatCedis(totals.taxable)}</dd>
            {totals.taxes.map((tax) => (
              <Fragment key={tax.code}>
                <dt className="font-semibold text-muted-foreground">
                  {tax.name} ({formatQuantity(tax.ratePercent)}%)
                </dt>
                <dd className="text-right font-bold">{formatCedis(tax.amountPesewas)}</dd>
              </Fragment>
            ))}
          </>
        ) : (
          <>
            <dt className="font-semibold text-muted-foreground">{taxLabel}</dt>
            <dd className="text-right font-bold">—</dd>
          </>
        )}
        <dt className="mt-1 text-base font-extrabold text-brand-text">Total</dt>
        <dd className="mt-1 text-right text-base font-black text-brand-text">{formatGHS(totals.total)}</dd>
      </dl>
    </EditorCard>
  )
}

export function SignOffCard({ draft, change }: { draft: Draft; change: Change }) {
  const note = (who: Draft["prepared"]) => (who.id ? "Signature prints if they've uploaded one" : who.name.trim() ? "Name only, no signature" : undefined)
  return (
    <EditorCard title="Notes & sign-off">
      <Field label="Notes (optional)">
        <Textarea rows={2} value={draft.notes} placeholder="e.g. Delivery to site, payment terms…" onChange={(event) => change((d) => ({ ...d, notes: event.target.value }))} className="min-h-[60px]" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Prepared by" hint={note(draft.prepared)}>
          <Input autoComplete="off" value={draft.prepared.name} onChange={(event) => change((d) => ({ ...d, prepared: renameSignatory(d.prepared, event.target.value) }))} />
        </Field>
        <Field label="Authorised by" hint={note(draft.authorised)}>
          <Input autoComplete="off" value={draft.authorised.name} placeholder="Optional" onChange={(event) => change((d) => ({ ...d, authorised: renameSignatory(d.authorised, event.target.value) }))} />
        </Field>
      </div>
    </EditorCard>
  )
}
