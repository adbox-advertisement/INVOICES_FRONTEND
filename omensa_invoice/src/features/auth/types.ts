import { z } from "zod"

export const userSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  role: z.enum(["ADMIN", "STAFF"]),
  isActive: z.boolean(),
  hasSignature: z.boolean(),
  lastLoginAt: z.string().nullable(),
})

export type User = z.infer<typeof userSchema>
