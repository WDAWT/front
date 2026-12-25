import { useSyncExternalStore } from "react"

/** Light, dark, or the one of the system. Only this browser remembers it: the API does not. */
export type Theme = "light" | "dark" | "system"

const STORAGE_KEY = "wdawt-theme"

const system = window.matchMedia("(prefers-color-scheme: dark)")
const listeners = new Set<() => void>()

export function setTheme(theme: Theme): void {
  localStorage.setItem(STORAGE_KEY, theme)
  apply()
}

/** The choice made in this browser. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, storedTheme)
}

/** Whether the page is dark now, whatever the reason. */
export function useIsDark(): boolean {
  return useSyncExternalStore(subscribe, isDark)
}

function storedTheme(): Theme {
  const theme = localStorage.getItem(STORAGE_KEY)
  return theme === "light" || theme === "dark" ? theme : "system"
}

/** The same rule as public/theme.js, which applies it before the first paint. */
function isDark(): boolean {
  const theme = storedTheme()
  return theme === "dark" || (theme === "system" && system.matches)
}

function apply(): void {
  document.documentElement.classList.toggle("dark", isDark())
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// The system changes at nightfall, or another tab changes the theme.
system.addEventListener("change", apply)
window.addEventListener("storage", apply)
