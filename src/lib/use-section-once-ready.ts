import { useEffect, useEffectEvent, useState } from "react"
import { useLocation } from "react-router"

/**
 * The browser goes to the section of the address at once. When the page is ready later, what is
 * above takes another height: this goes there again.
 */
export function useSectionOnceReady(isReady: boolean): void {
  const { hash } = useLocation()
  const [wasReady] = useState(isReady)
  const goThere = useEffectEvent(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
  })
  useEffect(() => {
    if (isReady && !wasReady) goThere()
  }, [isReady, wasReady])
}
