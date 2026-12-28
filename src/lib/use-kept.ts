import { useEffect, useState } from "react"
import { useLocation } from "react-router"

const kept = new Map<string, unknown>()

/**
 * What is chosen on a page and is not in its address. The way back finds it again, but another visit
 * to the same page starts without it.
 */
export function useKept<Value>(name: string, initial: Value) {
  const { key } = useLocation()
  const place = `${name} ${key}`
  const [value, setValue] = useState<Value>(() =>
    kept.has(place) ? (kept.get(place) as Value) : initial
  )
  useEffect(() => {
    kept.set(place, value)
  }, [place, value])
  return [value, setValue] as const
}
