import { useEffect, useRef } from "react"

/** For what takes the place of a step: the focus goes to it, and a screen reader reads it. */
export function useFocusWhen<Type extends HTMLElement>(isNext: boolean) {
  const element = useRef<Type>(null)
  useEffect(() => {
    if (isNext) element.current?.focus()
  }, [isNext])
  return element
}
