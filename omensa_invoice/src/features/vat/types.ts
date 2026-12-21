import { z } from "zod"

const totals = {
  /** Invoices with VAT. */
  invoiceCount: z.number(),
  /** Their value before tax: what the taxes are on. */
  salesExcludingTaxPesewas: z.number(),
  /** GETFund, NHIL and VAT charged, in print order. */
  taxes: z.array(z.object({ code: z.string(), name: z.string(), amountPesewas: z.number() })),
  /** What to pay GRA. */
  totalTaxPesewas: z.number(),
  salesIncludingTaxPesewas: z.number(),
  /** Invoices without VAT, for the return's other lines. */
  withoutVat: z.object({ invoiceCount: z.number(), salesPesewas: z.number() }),
}

export const vatMonthSummarySchema = z.object({
  /** "2026-12". */
  month: z.string(),
  /** "December 2026". */
  label: z.string(),
  ...totals,
  /** The last working day of the next month: when GRA expects the return and the payment. */
  dueBy: z.string(),
})

/** GET /vat/months?year=: each month up to this one, and the year's total. */
export const vatYearSchema = z.object({
  year: z.number(),
  taxes: z.array(z.object({ code: z.string(), name: z.string() })),
  months: z.array(vatMonthSummarySchema),
  total: z.object(totals),
})

/** GET /vat/months/:month: its totals and the invoices with VAT behind them. */
export const vatMonthSchema = vatMonthSummarySchema.extend({
  invoices: z.array(
    z.object({
      id: z.string(),
      numberFormatted: z.string(),
      issueDate: z.string(),
      status: z.string(),
      customer: z.string(),
      salesExcludingTaxPesewas: z.number(),
      taxes: z.array(z.object({ code: z.string(), amountPesewas: z.number() })),
      totalTaxPesewas: z.number(),
      totalPesewas: z.number(),
    }),
  ),
})

export type VatYear = z.infer<typeof vatYearSchema>
export type VatMonthSummary = z.infer<typeof vatMonthSummarySchema>
export type VatMonth = z.infer<typeof vatMonthSchema>
