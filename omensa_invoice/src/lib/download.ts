import type { AxiosResponse } from "axios"

/** Saves a file fetched with the sign-in header, under the name the server gave it. */
export function saveDownload(response: AxiosResponse<Blob>, fallbackName: string) {
  const disposition = String(response.headers["content-disposition"] ?? "")
  const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackName
  const url = URL.createObjectURL(response.data)
  const link = Object.assign(document.createElement("a"), { href: url, download: name })
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}
