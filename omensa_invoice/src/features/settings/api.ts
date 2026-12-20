import { api } from "@/api/client"
import { settingsSchema } from "./types"

export async function getSettings(signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/settings", { signal })
  return settingsSchema.parse(data)
}

/** PATCH /settings (admins): send only what changes. */
export async function updateSettings(changes: { defaultAuthorisedById?: string | null }) {
  const { data } = await api.patch<unknown>("/settings", changes)
  return settingsSchema.parse(data)
}
