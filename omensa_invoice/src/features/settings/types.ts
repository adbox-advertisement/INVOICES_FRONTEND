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
  defaultTaxRate: z.number(),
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
