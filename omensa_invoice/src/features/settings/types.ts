import { z } from "zod"

export const paymentAccountSchema = z.object({
  id: z.string(),
  kind: z.enum(["BANK", "MOBILE_MONEY"]),
  bankName: z.string().nullable(),
  accountName: z.string(),
  branch: z.string().nullable(),
  accountNumber: z.string(),
  sortOrder: z.number(),
})

/** GET /settings: the letterhead, footer and defaults every invoice prints with. */
export const settingsSchema = z.object({
  name: z.string(),
  tagline: z.string().nullable(),
  productLines: z.array(z.string()),
  primaryAddressLabel: z.string().nullable(),
  primaryAddress: z.string().nullable(),
  secondaryAddressLabel: z.string().nullable(),
  secondaryAddress: z.string().nullable(),
  postalAddress: z.string().nullable(),
  phones: z.array(z.string()),
  email: z.string().nullable(),
  taxLabel: z.string(),
  /** Unused since the taxes became lines (below). */
  defaultTaxRate: z.number(),
  /** Whether new invoices start with "Charge VAT" on. */
  chargeVatByDefault: z.boolean().default(false),
  /** What "Charge VAT" adds, in print order, each on the value before tax. */
  taxes: z.array(z.object({ code: z.string(), name: z.string(), ratePercent: z.number() })).default([]),
  proformaValidityDays: z.number(),
  validityNote: z.string().nullable(),
  footerMessage: z.string().nullable(),
  nextInvoiceNumber: z.number(),
  nextInvoiceNumberFormatted: z.string(),
  nextReceiptNumberFormatted: z.string().optional(),
  defaultAuthorisedBy: z.object({ id: z.string(), name: z.string() }).nullable(),
  paymentAccounts: z.array(paymentAccountSchema),
})

export type CompanySettings = z.infer<typeof settingsSchema>
export type PaymentAccount = z.infer<typeof paymentAccountSchema>
