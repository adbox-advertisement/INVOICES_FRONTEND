import { z } from "zod"

export const invoiceTypeSchema = z.enum(["INVOICE", "PROFORMA"])
export const invoiceStatusSchema = z.enum(["UNPAID", "PAID", "VOID"])

export type InvoiceType = z.infer<typeof invoiceTypeSchema>
export type InvoiceStatus = z.infer<typeof invoiceStatusSchema>

const common = {
  id: z.string(),
  type: invoiceTypeSchema,
  number: z.number(),
  /** As printed: "0001534". */
  numberFormatted: z.string(),
  issueDate: z.string(),
  validUntil: z.string().nullable(),
  status: invoiceStatusSchema,
  paidAt: z.string().nullable(),
  voidedAt: z.string().nullable(),
  voidReason: z.string().nullable(),
  customerId: z.string(),
  billTo: z.object({ name: z.string(), phone: z.string().nullable(), address: z.string().nullable() }),
  subtotalPesewas: z.number(),
  discountPesewas: z.number(),
  /** "Total excluding tax": what any taxes are on. */
  totalExcludingTaxPesewas: z.number().optional(),
  /** Saved with VAT: GETFund, NHIL and VAT lines. */
  chargeVat: z.boolean().default(false),
  taxLabel: z.string(),
  /** The tax lines' rates added up (20 with VAT). */
  taxRate: z.number(),
  taxPesewas: z.number(),
  totalPesewas: z.number(),
  sourceId: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
}

export const invoiceSummarySchema = z.object({
  ...common,
  itemCount: z.number(),
  preparedByName: z.string().nullable(),
})

const signatorySchema = z
  .object({ userId: z.string().nullable(), name: z.string().nullable(), signature: z.string().nullable() })
  .nullable()

/** "GETFund (2.5% on 2,000.00)": 50.00. */
export const taxLineSchema = z.object({
  code: z.string(),
  name: z.string(),
  ratePercent: z.number(),
  basePesewas: z.number(),
  amountPesewas: z.number(),
})

export const invoiceSchema = z.object({
  ...common,
  /** As issued, in print order; none without VAT. */
  taxes: z.array(taxLineSchema).default([]),
  items: z.array(
    z.object({
      position: z.number(),
      description: z.string(),
      quantity: z.number(),
      unitPricePesewas: z.number(),
      amountPesewas: z.number(),
      productId: z.string().nullable(),
    }),
  ),
  notes: z.string().nullable(),
  preparedBy: signatorySchema,
  authorisedBy: signatorySchema,
  /** What its receipts add up to, what is left to receive, and how many there are. */
  receivedPesewas: z.number().default(0),
  balancePesewas: z.number().optional(),
  receiptCount: z.number().default(0),
})

export const invoicePageSchema = z.object({
  data: z.array(invoiceSummarySchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  /** Over every invoice matching the filters (not just this page); void ones left out. */
  summary: z.object({
    totalPesewas: z.number(),
    paidPesewas: z.number(),
    unpaidPesewas: z.number(),
    /** Unpaid, less part payments already received against it. */
    outstandingPesewas: z.number().optional(),
  }),
})

export const invoiceEventSchema = z.object({
  id: z.string(),
  type: z.enum(["CREATED", "UPDATED", "MARKED_PAID", "MARKED_UNPAID", "VOIDED", "RECEIPT_ISSUED", "RECEIPT_VOIDED"]),
  actor: z.object({ id: z.string(), name: z.string() }).nullable(),
  changes: z.unknown().nullable(),
  createdAt: z.string(),
})

export const nextNumberSchema = z.object({ number: z.number(), numberFormatted: z.string() })

export type InvoiceSummary = z.infer<typeof invoiceSummarySchema>
export type Invoice = z.infer<typeof invoiceSchema>
export type InvoicePage = z.infer<typeof invoicePageSchema>
export type InvoiceEvent = z.infer<typeof invoiceEventSchema>

export interface InvoiceFilters {
  search?: string
  type?: InvoiceType
  status?: InvoiceStatus
  customerId?: string
  from?: string
  to?: string
}

export interface InvoiceListQuery extends InvoiceFilters {
  page?: number
  pageSize?: number
}

/** The body of POST /invoices and PUT /invoices/:id. Money in pesewas. */
export interface InvoiceInput {
  type: InvoiceType
  number?: number
  issueDate: string
  status?: "PAID" | "UNPAID"
  customer: { id?: string; name: string; phone: string | null; address: string | null }
  items: Array<{ description: string; quantity: number; unitPricePesewas: number }>
  discountPesewas: number
  /** Adds the company's taxes to a new invoice; an edit keeps those it was issued with. */
  chargeVat: boolean
  notes: string | null
  preparedById?: string | null
  preparedByName?: string | null
  authorisedById?: string | null
  authorisedByName?: string | null
  sourceId?: string
}
