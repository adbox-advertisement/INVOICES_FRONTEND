import { addDays, today } from "@/lib/dates"
import { cedisToPesewas, computeTotals } from "@/lib/money"
import type { DocumentData } from "../document/InvoiceDocument"
import type { Invoice, InvoiceInput, InvoiceStatus, InvoiceType } from "../types"

// The editor holds what the fields show (strings), and converts to pesewas only to preview and save.

export interface DraftItem {
  key: string
  description: string
  quantity: string
  price: string
}

/** A signature line. Untouched, the server keeps its default (you, or the current one when editing). */
export interface DraftSignatory {
  id: string | null
  name: string
  touched: boolean
  /** The user it started as, so retyping their name links their signature again. */
  linked: { id: string; name: string } | null
}

export interface Draft {
  type: InvoiceType
  number: string
  issueDate: string
  status: "PAID" | "UNPAID"
  customer: { id?: string; name: string; phone: string; address: string }
  items: DraftItem[]
  discount: string
  taxRate: string
  notes: string
  prepared: DraftSignatory
  authorised: DraftSignatory
  sourceId?: string
}

let keySeed = 0
export const newItem = (item: Partial<Omit<DraftItem, "key">> = {}): DraftItem => ({
  key: `item-${++keySeed}`,
  description: "",
  quantity: "1",
  price: "",
  ...item,
})

const signatory = (user: { id: string; name: string } | null | undefined): DraftSignatory => ({
  id: user?.id ?? null,
  name: user?.name ?? "",
  touched: false,
  linked: user ? { id: user.id, name: user.name } : null,
})

const fromPesewas = (pesewas: number) => (pesewas ? String(pesewas / 100) : "")

export function blankDraft(options: {
  type: InvoiceType
  me: { id: string; name: string } | null
  defaultAuthoriser: { id: string; name: string } | null
  defaultTaxRate: number
}): Draft {
  return {
    type: options.type,
    number: "",
    issueDate: today(),
    status: "UNPAID",
    customer: { name: "", phone: "", address: "" },
    items: [newItem()],
    discount: "",
    taxRate: options.defaultTaxRate ? String(options.defaultTaxRate) : "",
    notes: "",
    prepared: signatory(options.me),
    authorised: signatory(options.defaultAuthoriser),
  }
}

/** Duplicate as new, or raise an invoice from a pro forma: the same customer and lines, today's date, a new number. */
export function draftFromSource(source: Invoice, base: Draft, type: InvoiceType): Draft {
  return {
    ...base,
    type,
    customer: { id: source.customerId, name: source.billTo.name, phone: source.billTo.phone ?? "", address: source.billTo.address ?? "" },
    items: source.items.map((item) => newItem({ description: item.description, quantity: String(item.quantity), price: fromPesewas(item.unitPricePesewas) })),
    discount: fromPesewas(source.discountPesewas),
    taxRate: source.taxRate ? String(source.taxRate) : "",
    notes: source.notes ?? "",
    sourceId: source.id,
  }
}

export function draftFromInvoice(invoice: Invoice): Draft {
  const linked = (who: Invoice["preparedBy"]): DraftSignatory => ({
    id: who?.userId ?? null,
    name: who?.name ?? "",
    touched: false,
    linked: who?.userId ? { id: who.userId, name: who.name ?? "" } : null,
  })
  return {
    type: invoice.type,
    number: String(invoice.number),
    issueDate: invoice.issueDate,
    status: invoice.status === "PAID" ? "PAID" : "UNPAID",
    customer: { id: invoice.customerId, name: invoice.billTo.name, phone: invoice.billTo.phone ?? "", address: invoice.billTo.address ?? "" },
    items: invoice.items.map((item) => newItem({ description: item.description, quantity: String(item.quantity), price: fromPesewas(item.unitPricePesewas) })),
    discount: fromPesewas(invoice.discountPesewas),
    taxRate: invoice.taxRate ? String(invoice.taxRate) : "",
    notes: invoice.notes ?? "",
    prepared: linked(invoice.preparedBy),
    authorised: linked(invoice.authorisedBy),
  }
}

/** Typing a name by hand unlinks the user (no signature prints), unless it's their name again. */
export function renameSignatory(current: DraftSignatory, name: string): DraftSignatory {
  const relinked = current.linked && name.trim().toLowerCase() === current.linked.name.trim().toLowerCase()
  return { ...current, name, touched: true, id: relinked ? current.linked!.id : null }
}

const num = (value: string) => {
  const n = parseFloat(value.replace(/,/g, ""))
  return Number.isFinite(n) ? n : 0
}

export const isBlankItem = (item: DraftItem) => !item.description.trim() && !num(item.price) && (item.quantity.trim() === "" || num(item.quantity) === 1)

export function filledItems(draft: Draft) {
  return draft.items.filter((item) => !isBlankItem(item))
}

export function draftTotals(draft: Draft) {
  const items = filledItems(draft).map((item) => ({ quantity: num(item.quantity), unitPricePesewas: cedisToPesewas(item.price) }))
  return computeTotals(items, cedisToPesewas(draft.discount), num(draft.taxRate))
}

const decimals = (value: string) => (value.split(".")[1] ?? "").length

export interface DraftProblem {
  message: string
  /** The id of the field to focus. */
  field: string
}

export function validateDraft(draft: Draft): DraftProblem | null {
  if (draft.number.trim() && !/^\d{1,7}$/.test(draft.number.trim())) {
    return { message: "The number must be digits only, up to 7 (like 0000001).", field: "doc-number" }
  }
  if (draft.number.trim() && Number(draft.number) < 1) return { message: "The number must be 1 or more.", field: "doc-number" }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.issueDate)) return { message: "Choose the date.", field: "doc-date" }
  if (!draft.customer.name.trim()) return { message: "Enter who the document is billed to.", field: "customer-name" }
  const items = filledItems(draft)
  if (!items.length) return { message: "Add at least one item.", field: `item-desc-${draft.items[0]?.key}` }
  for (const item of items) {
    const position = draft.items.indexOf(item) + 1
    if (!item.description.trim()) return { message: `Describe item ${position}.`, field: `item-desc-${item.key}` }
    if (!(num(item.quantity) > 0) || decimals(item.quantity) > 3) return { message: `Item ${position} needs a quantity above 0 (up to 3 decimals).`, field: `item-qty-${item.key}` }
    if (num(item.price) < 0 || decimals(item.price) > 2) return { message: `Item ${position}'s price can have at most 2 decimals.`, field: `item-price-${item.key}` }
  }
  const tax = num(draft.taxRate)
  if (tax < 0 || tax > 100 || decimals(draft.taxRate) > 2) return { message: "The tax rate must be between 0 and 100%.", field: "doc-tax" }
  if (decimals(draft.discount) > 2) return { message: "The discount can have at most 2 decimals.", field: "doc-discount" }
  return null
}

/** The body for POST /invoices (create) or PUT /invoices/:id (edit). */
export function draftToInput(draft: Draft, mode: { kind: "create" } | { kind: "edit"; number: number }): InvoiceInput {
  const typed = draft.number.trim() ? Number(draft.number) : undefined
  const sign = (who: DraftSignatory, key: "prepared" | "authorised") =>
    who.touched ? { [`${key}ById`]: who.id, [`${key}ByName`]: who.name.trim() || null } : {}
  return {
    type: draft.type,
    number: mode.kind === "create" ? typed : typed !== undefined && typed !== mode.number ? typed : undefined,
    issueDate: draft.issueDate,
    ...(mode.kind === "create" ? { status: draft.status, sourceId: draft.sourceId } : {}),
    customer: {
      ...(draft.customer.id ? { id: draft.customer.id } : {}),
      name: draft.customer.name.trim(),
      phone: draft.customer.phone.trim() || null,
      address: draft.customer.address.trim() || null,
    },
    items: filledItems(draft).map((item) => ({
      description: item.description.trim(),
      quantity: num(item.quantity),
      unitPricePesewas: cedisToPesewas(item.price),
    })),
    discountPesewas: cedisToPesewas(draft.discount),
    taxRate: num(draft.taxRate),
    notes: draft.notes.trim() || null,
    ...sign(draft.prepared, "prepared"),
    ...sign(draft.authorised, "authorised"),
  }
}

/** What the live preview prints for the draft. */
export function draftToDocument(
  draft: Draft,
  context: {
    /** The number the save will get, as printed (a typed number already used moves to the next free one). */
    numberPreview: string
    status: InvoiceStatus
    taxLabel: string
    validityDays: number
    signatures: { prepared: string | null; authorised: string | null }
  },
): DocumentData {
  const totals = draftTotals(draft)
  const items = filledItems(draft)
  return {
    type: draft.type,
    numberFormatted: context.numberPreview,
    issueDate: draft.issueDate,
    validUntil: draft.type === "PROFORMA" && draft.issueDate ? addDays(draft.issueDate, context.validityDays) : null,
    status: context.status,
    billTo: { name: draft.customer.name.trim(), phone: draft.customer.phone.trim() || null, address: draft.customer.address.trim() || null },
    items: items.map((item, index) => ({
      description: item.description.trim(),
      quantity: num(item.quantity),
      unitPricePesewas: cedisToPesewas(item.price),
      amountPesewas: totals.lines[index],
    })),
    subtotalPesewas: totals.subtotal,
    discountPesewas: totals.discount,
    taxLabel: context.taxLabel,
    taxRate: num(draft.taxRate),
    taxPesewas: totals.tax,
    totalPesewas: totals.total,
    notes: draft.notes.trim() || null,
    preparedBy: { name: draft.prepared.name.trim() || null, signature: draft.prepared.id ? context.signatures.prepared : null },
    authorisedBy: { name: draft.authorised.name.trim() || null, signature: draft.authorised.id ? context.signatures.authorised : null },
  }
}
