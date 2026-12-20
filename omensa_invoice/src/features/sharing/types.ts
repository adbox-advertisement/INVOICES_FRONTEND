import { z } from "zod"

/** Invoices and pro formas share one endpoint family; receipts have their own. */
export type ShareKind = "invoices" | "receipts"

/** GET /invoices/:id/share and GET /receipts/:id/share. */
export const shareDetailsSchema = z.object({
  /** The PDF's name: "Invoice 0001534 - Samasila.pdf". */
  fileName: z.string(),
  /** Sent with the PDF. */
  message: z.string(),
  recipient: z.object({
    name: z.string(),
    phone: z.string().nullable(),
    /** The phone in international form ("233244839150"), or null without a usable one. */
    whatsappNumber: z.string().nullable(),
  }),
  /** A WhatsApp chat with the customer, the message filled in. */
  whatsappUrl: z.string().nullable(),
  /** WhatsApp's contact picker, the message filled in. */
  whatsappChooseContactUrl: z.string(),
})

export type ShareDetails = z.infer<typeof shareDetailsSchema>
