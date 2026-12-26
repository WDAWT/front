import { useRef } from "react"

/**
 * For changes that follow each other: each one replaces the one before, instead of adding to it.
 *
 * « 1 » is only on the way to « 12 ». Meanwhile, it must not cut some sets, nor bring together those
 * that were different. It starts again from there once something else has changed the value.
 */
export function useReplaced<Value>(
  value: Value,
  onChange: (value: Value) => void
) {
  const last = useRef<{ before: Value; after: Value }>(undefined)
  return (change: (before: Value) => Value) => {
    const before = last.current?.after === value ? last.current.before : value
    const after = change(before)
    last.current = { before, after }
    onChange(after)
  }
}
