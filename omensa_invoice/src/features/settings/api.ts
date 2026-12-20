import { api } from "@/api/client"
import { settingsSchema } from "./types"

export async function getSettings(signal?: AbortSignal) {
  const { data } = await api.get<unknown>("/settings", { signal })
  return settingsSchema.parse(data)
}
