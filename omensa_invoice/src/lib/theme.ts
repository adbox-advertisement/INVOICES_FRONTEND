import { useCallback, useSyncExternalStore } from "react"

export type ThemeChoice = "light" | "dark" | "system"
const KEY = "omensa-theme"
/** Light unless someone picks Dark or Match device in the account menu. */
const DEFAULT_THEME: ThemeChoice = "light"
const listeners = new Set<() => void>()

function stored(): ThemeChoice {
  try {
    const value = localStorage.getItem(KEY)
    return value === "light" || value === "dark" || value === "system" ? value : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

const media = () => window.matchMedia("(prefers-color-scheme: dark)")

/** Puts `.dark` on <html> for the chosen theme. Called before the first render, and on change. */
export function applyTheme(choice: ThemeChoice = stored()) {
  const dark = choice === "dark" || (choice === "system" && media().matches)
  document.documentElement.classList.toggle("dark", dark)
}

export function useTheme() {
  const choice = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange)
      const system = () => { applyTheme(); onChange() }
      media().addEventListener("change", system)
      return () => {
        listeners.delete(onChange)
        media().removeEventListener("change", system)
      }
    },
    stored,
  )
  const setChoice = useCallback((next: ThemeChoice) => {
    try {
      if (next === DEFAULT_THEME) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, next)
    } catch {
      /* Not remembered, but still applied. */
    }
    applyTheme(next)
    listeners.forEach((listener) => listener())
  }, [])
  return { choice, setChoice }
}
