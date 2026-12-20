import { z } from "zod"

export const paymentMethodSchema = z.enum(["CASH", "MOBILE_MONEY", "BANK_TRANSFER", "CHEQUE"])
export const receiptStatusSchema = z.enum(["ISSUED", "VOID"])

export type PaymentMethod = z.infer<typeof paymentMethodSchema>
export type ReceiptStatus = z.infer<typeof receiptStatusSchema>

const common = {
  id: z.string(),
  number: z.number(),
  /** As printed: "0000001". */
  numberFormatted: z.string(),
  receivedOn: z.string(),
  status: receiptStatusSchema,
  voidedAt: z.string().nullable(),
  voidReason: z.string().nullable(),
  invoice: z.object({
    id: z.string(),
    number: z.number(),
    numberFormatted: z.string(),
    type: z.enum(["INVOICE", "PROFORMA"]),
    issueDate: z.string(),
    status: z.enum(["UNPAID", "PAID", "VOID"]),
  }),
  receivedFrom: z.object({ name: z.string(), phone: z.string().nullable() }),
  amountPesewas: z.number(),
  method: paymentMethodSchema,
  reference: z.string().nullable(),
  notes: z.string().nullable(),
  /** The invoice as it stood when the receipt was issued, as printed. */
  invoiceTotalPesewas: z.number(),
  previouslyReceivedPesewas: z.number(),
  balanceAfterPesewas: z.number(),
  createdAt: z.string(),
}

export const receiptSummarySchema = z.object({ ...common, receivedByName: z.string().nullable() })

export const receiptSchema = z.object({
  ...common,
  receivedBy: z.object({ userId: z.string().nullable(), name: z.string().nullable(), signature: z.string().nullable() }).nullable(),
})

export const receiptPageSchema = z.object({
  data: z.array(receiptSummarySchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  /** Over every receipt matching the filters; void ones left out. */
  summary: z.object({ receivedPesewas: z.number() }),
})

export type Receipt = z.infer<typeof receiptSchema>
export type ReceiptSummary = z.infer<typeof receiptSummarySchema>

export interface ReceiptListQuery {
  search?: string
  method?: PaymentMethod
  status?: ReceiptStatus
  invoiceId?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

/** POST /receipts. Money in pesewas. */
export interface ReceiptInput {
  invoiceId: string
  amountPesewas: number
  method: PaymentMethod
  reference: string | null
  receivedOn: string
  notes: string | null
}
