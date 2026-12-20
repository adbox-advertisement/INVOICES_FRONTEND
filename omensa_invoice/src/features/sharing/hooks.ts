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
 * Phones and tablets attach the PDF through their share sheet, which lists WhatsApp and then its
 * contacts. A computer's share menu often has no WhatsApp, so there the PDF is downloaded and the
 * WhatsApp chat opened beside it.
 */
export function canShareFile(file: File | null) {
  if (!file || typeof navigator.canShare !== "function") return false
  const touch = window.matchMedia("(pointer: coarse)").matches
  try {
    return touch && navigator.canShare({ files: [file] })
  } catch {
    return false
  }
}
