import { useEffect } from "react"

/**
 * Says if leaving a form would lose something, and asks before the tab closes.
 *
 * `onChange` must stay the same function: it is only called when the answer changes.
 */
export function useUnsaved(
  hasChanges: boolean,
  onChange: (hasChanges: boolean) => void
): void {
  useEffect(() => {
    onChange(hasChanges)
    if (!hasChanges) return
    const ask = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", ask)
    return () => window.removeEventListener("beforeunload", ask)
  }, [hasChanges, onChange])

  useEffect(() => () => onChange(false), [onChange])
}
