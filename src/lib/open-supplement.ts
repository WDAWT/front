import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router"

const PARAMETER = "supplement"
/** The page is just before the sheet in the history. A shared link has nothing before it. */
const FROM_PAGE = { isFromPage: true }

/** For the link that opens the sheet of a supplement: `<Link {...supplementLink(id)}>`. */
export function supplementLink(id: string) {
  return {
    to: `?${new URLSearchParams({ [PARAMETER]: id })}`,
    state: FROM_PAGE,
    preventScrollReset: true,
  }
}

/** The supplement whose sheet is open. The address knows it: links and the Back button work. */
export function useOpenSupplement<T extends { id: string }>(supplements: T[]) {
  const location = useLocation()
  const navigate = useNavigate()
  const [parameters, setParameters] = useSearchParams()
  const id = parameters.get(PARAMETER)
  const open = supplements.find((supplement) => supplement.id === id)

  // While the sheet closes, it still shows what it held.
  const [latest, setLatest] = useState(open)
  if (open && open !== latest) setLatest(open)

  // Going back takes a moment: closing twice would leave the page.
  const isClosing = useRef(false)
  useEffect(() => {
    isClosing.current = false
  }, [location])

  function close() {
    if (isClosing.current) return
    isClosing.current = true
    if (location.state?.isFromPage) {
      void navigate(-1)
    } else {
      const others = new URLSearchParams(parameters)
      others.delete(PARAMETER)
      setParameters(others, { replace: true, preventScrollReset: true })
    }
  }

  return { isOpen: open !== undefined, supplement: open ?? latest, close }
}
