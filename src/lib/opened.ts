import { useEffect, useRef } from "react"
import {
  useBlocker,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router"

// What is open above a profile is in its address, so that links and the Back button work:
// `?supplement=:id` is a sheet, `?add` an empty form and `?edit=:id` a filled one.
const OPENED = ["supplement", "tab", "add", "edit"]

export type SheetTab = "details" | "stock"

/** For a link that opens something above its own page: `<Link {...sheetLink(id)}>`. */
function linkTo(search: string) {
  return {
    to: search,
    // The page is just before it in the history. A shared link has nothing before it.
    state: { isFromPage: true },
    preventScrollReset: true,
  }
}

export const sheetLink = (id: string) => linkTo(`?supplement=${id}`)
export const editLink = (id: string) => linkTo(`?edit=${id}`)
export const ADD_LINK = linkTo("?add")

function isForm(search: string): boolean {
  const parameters = new URLSearchParams(search)
  return parameters.has("add") || parameters.has("edit")
}

/**
 * What is open, and how to close it.
 *
 * `mustAsk` says if something typed would be lost. Then nothing leaves the page, not even the Back
 * button, before `question` has its answer.
 */
export function useOpened(mustAsk: () => boolean = () => false) {
  const location = useLocation()
  const navigate = useNavigate()
  const [parameters, setParameters] = useSearchParams()
  const blocker = useBlocker(
    // A form that is closing still holds what was typed.
    ({ currentLocation }) => isForm(currentLocation.search) && mustAsk()
  )

  // Going back takes a moment: closing twice would leave the page.
  const isClosing = useRef(false)
  useEffect(() => {
    isClosing.current = false
  }, [location, blocker.state])

  function close() {
    if (isClosing.current) return
    isClosing.current = true
    if (location.state?.isFromPage) {
      void navigate(-1)
    } else {
      const others = new URLSearchParams(parameters)
      for (const name of OPENED) others.delete(name)
      setParameters(others, { replace: true, preventScrollReset: true })
    }
  }

  const tab: SheetTab = parameters.get("tab") === "stock" ? "stock" : "details"

  /** The Back button closes the sheet, whatever the tab: it is the same page of the history. */
  function showTab(tab: SheetTab) {
    const others = new URLSearchParams(parameters)
    if (tab === "stock") others.set("tab", tab)
    else others.delete("tab")
    setParameters(others, {
      replace: true,
      state: location.state,
      preventScrollReset: true,
    })
  }

  return {
    parameters,
    tab,
    showTab,
    close,
    question:
      blocker.state === "blocked"
        ? { stay: blocker.reset, leave: blocker.proceed }
        : undefined,
  }
}
