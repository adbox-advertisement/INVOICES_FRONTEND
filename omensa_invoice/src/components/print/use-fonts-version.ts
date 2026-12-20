import { useEffect, useState } from "react"

/** Re-measure once web fonts arrive: Montserrat is wider than the fallback. */
export function useFontsVersion() {
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!document.fonts) return
    let alive = true
    const bump = () => alive && setVersion((v) => v + 1)
    void document.fonts.ready.then(bump)
    document.fonts.addEventListener?.("loadingdone", bump)
    return () => {
      alive = false
      document.fonts.removeEventListener?.("loadingdone", bump)
    }
  }, [])
  return version
}
