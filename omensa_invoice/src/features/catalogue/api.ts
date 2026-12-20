import { z } from "zod"
import { api } from "@/api/client"

export const customerSchema = z.object({
  id: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  invoiceCount: z.number(),
})

export const productSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** The last price charged, or null for a product never invoiced. */
  unitPricePesewas: z.number().nullable(),
  isActive: z.boolean(),
})

export type Customer = z.infer<typeof customerSchema>
export type Product = z.infer<typeof productSchema>

const pageOf = <T extends z.ZodType>(item: T) => z.object({ data: z.array(item), total: z.number() })

export async function searchCustomers(search: string, signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/customers", { params: { search: search || undefined, pageSize: 20 }, signal })
  return pageOf(customerSchema).parse(data).data
}

export async function searchProducts(search: string, signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/products", { params: { search: search || undefined, pageSize: 40 }, signal })
  return pageOf(productSchema).parse(data).data
}
