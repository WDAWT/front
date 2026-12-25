import { useEffect, useRef, type RefObject } from "react"

/** For what comes after an answer: someone may have left the form while it was being saved. */
export function useIsShown(): RefObject<boolean> {
  const isShown = useRef(false)
  useEffect(() => {
    isShown.current = true
    return () => {
      isShown.current = false
    }
  }, [])
  return isShown
}
