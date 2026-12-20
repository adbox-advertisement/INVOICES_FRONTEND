import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"

// Shared by the printed documents (the A4 invoice, the A5 receipt): a preview that scales the
// real-size sheets to fit, and a full-size copy that is the only thing a print shows.

/** Shrinks 210mm-wide sheets to the width available, keeping the layout exactly as printed. */
export function ScaledPages({ children, className }: { children: ReactNode; className?: string }) {
  const outerRef = useRef<HTMLDivElement>(null)
  const innerRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState({ scale: 1, width: 0, height: 0 })

  useLayoutEffect(() => {
    const outer = outerRef.current
    const inner = innerRef.current
    if (!outer || !inner) return
    const fit = () => {
      const width = inner.offsetWidth
      if (!width || !outer.clientWidth) return
      const scale = Math.min(1, outer.clientWidth / width)
      setBox({ scale, width: width * scale, height: inner.offsetHeight * scale })
    }
    // Observing reports the first size straight away, before the browser paints.
    const observer = new ResizeObserver(fit)
    observer.observe(outer)
    observer.observe(inner)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={outerRef} className={cn("w-full min-w-0", className)}>
      <div className="relative mx-auto" style={{ width: box.width || undefined, height: box.height || undefined }}>
        <div ref={innerRef} className="absolute left-0 top-0 w-[210mm] origin-top-left" style={{ transform: `scale(${box.scale})` }}>
          {children}
        </div>
      </div>
    </div>
  )
}

const PAGE_SIZE = {
  A4: "210mm 297mm",
  /** A5 landscape: half an A4 sheet, the invoice's width. */
  A5: "210mm 148mm",
}

/** The document at full size in #print-root, which is all a print shows (styles/index.css). */
export function PrintCopy({ children, className, pageSize }: { children: ReactNode; className?: string; pageSize: keyof typeof PAGE_SIZE }) {
  const [host] = useState(() => Object.assign(document.createElement("div"), { id: "print-root" }))
  useEffect(() => {
    document.body.appendChild(host)
    return () => host.remove()
  }, [host])
  return createPortal(
    <>
      <style>{`@page { size: ${PAGE_SIZE[pageSize]}; margin: 0; }`}</style>
      <div className={className}>{children}</div>
    </>,
    host,
  )
}
