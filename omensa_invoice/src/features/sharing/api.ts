import { api } from "@/api/client"
import { shareDetailsSchema, type ShareKind } from "./types"

export async function getShareDetails(kind: ShareKind, id: string, signal?: AbortSignal) {
  const { data } = await api.get<unknown>(`/${kind}/${id}/share`, { signal })
  return shareDetailsSchema.parse(data)
}

/** The document as the server draws it: the same layout the page prints. */
export async function getDocumentPdf(kind: ShareKind, id: string, signal?: AbortSignal) {
  const { data } = await api.get<Blob>(`/${kind}/${id}/pdf`, { responseType: "blob", signal })
  return data
}

/** Saves a file through the browser's downloads. */
export function saveFile(file: File) {
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement("a"), { href: url, download: file.name })
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
