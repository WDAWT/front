import { useSyncExternalStore } from "react"

// The same limit as `md` in the classes.
const phone = window.matchMedia("(width < 48rem)")

/** Only for what classes cannot do, such as another component. */
export function useIsPhone(): boolean {
  return useSyncExternalStore(subscribe, () => phone.matches)
}

function subscribe(listener: () => void): () => void {
  phone.addEventListener("change", listener)
  return () => phone.removeEventListener("change", listener)
}
