import { useEffect } from "react"

/** While printing, the page title is what browsers suggest as the PDF's file name. */
export function usePrintTitle(title: string | undefined) {
  useEffect(() => {
    if (!title) return
    let previous = document.title
    const before = () => { previous = document.title; document.title = title }
    const after = () => { document.title = previous }
    window.addEventListener("beforeprint", before)
    window.addEventListener("afterprint", after)
    return () => {
      window.removeEventListener("beforeprint", before)
      window.removeEventListener("afterprint", after)
    }
  }, [title])
}
