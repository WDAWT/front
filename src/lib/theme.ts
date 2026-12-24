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

/** Whether the page is dark now, whatever the reason. */
export function useIsDark(): boolean {
  return useSyncExternalStore(subscribe, isDark)
}

/** The same rule as public/theme.js, which applies it before the first paint. */
function isDark(): boolean {
  const theme = localStorage.getItem(STORAGE_KEY)
  return theme === "dark" || (theme !== "light" && system.matches)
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
