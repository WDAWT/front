import { useSyncExternalStore } from "react"

const listeners = new Set<() => void>()

/** One of these values, from one visit to the next on this device. */
export function useStored<Value extends string | number | boolean>(
  key: string,
  values: readonly Value[],
  initial: Value
) {
  const read = () => {
    const text = localStorage.getItem(key)
    return values.find((value) => `${value}` === text) ?? initial
  }
  const value = useSyncExternalStore(subscribe, read)
  function store(value: Value) {
    localStorage.setItem(key, `${value}`)
    for (const listener of listeners) listener()
  }
  return [value, store] as const
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  // Another tab changes it.
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}
