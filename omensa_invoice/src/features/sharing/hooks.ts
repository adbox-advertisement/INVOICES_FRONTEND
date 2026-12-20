import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import { getDocumentPdf, getShareDetails } from "./api"
import type { ShareKind } from "./types"

/**
 * The PDF and the message, fetched as soon as the document's page opens. A phone opens its share
 * sheet only straight from a tap, never after waiting on the network, so both must be ready by
 * then. `version` changes whenever the document does (its updatedAt), which fetches them afresh.
 */
export function useShareKit(kind: ShareKind, id: string, version: string) {
  const details = useQuery({
    queryKey: ["sharing", kind, id, version, "details"],
    queryFn: ({ signal }) => getShareDetails(kind, id, signal),
    staleTime: 5 * 60_000,
  })
  const pdf = useQuery({
    queryKey: ["sharing", kind, id, version, "pdf"],
    queryFn: ({ signal }) => getDocumentPdf(kind, id, signal),
    staleTime: 5 * 60_000,
  })
  const file = useMemo(
    () => (details.data && pdf.data ? new File([pdf.data], details.data.fileName, { type: "application/pdf" }) : null),
    [details.data, pdf.data],
  )
  return {
    details: details.data,
    file,
    error: details.error ?? pdf.error,
    retry: () => {
      if (details.isError) void details.refetch()
      if (pdf.isError) void pdf.refetch()
    },
  }
}

/**
 * Whether this browser can hand the PDF itself to the device's share menu: every phone, and
 * computers with Safari, Edge or Chrome on Windows and macOS. WhatsApp then receives the file
 * directly (the app on a phone, the desktop app on a computer). Elsewhere the PDF is downloaded
 * and the WhatsApp chat opened beside it.
 */
export function canShareFile(file: File | null) {
  if (!file || typeof navigator.canShare !== "function") return false
  try {
    return navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}
