import { useCallback, useEffect, useRef } from "react"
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

export const sheetLink = (id: string, tab: SheetTab = "details") =>
  linkTo(`?supplement=${id}${tab === "stock" ? "&tab=stock" : ""}`)
export const editLink = (id: string) => linkTo(`?edit=${id}`)
export const ADD_LINK = linkTo("?add")

/** The same link for your own page, from any page. */
export function onMyPage(link: ReturnType<typeof linkTo>, pathname: string) {
  const isThere = pathname === "/me"
  return {
    ...link,
    to: `/me${link.to}`,
    // Elsewhere, closing what it opens must stay on your page.
    state: isThere ? link.state : undefined,
  }
}

/** What an address opens, whatever its tab. */
function placeOf({ pathname, search }: { pathname: string; search: string }) {
  const parameters = new URLSearchParams(search)
  parameters.delete("tab")
  return `${pathname}?${parameters}`
}

/**
 * What is open, and how to close it.
 *
 * A form says with `setHasChanges` that something typed would be lost. Then nothing leaves it, not
 * even the Back button, before `question` has its answer.
 */
export function useOpened() {
  const location = useLocation()
  const navigate = useNavigate()
  const [parameters, setParameters] = useSearchParams()

  const hasChanges = useRef(false)
  const setHasChanges = useCallback((value: boolean) => {
    hasChanges.current = value
  }, [])
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges.current && placeOf(currentLocation) !== placeOf(nextLocation)
  )

  // Going back takes a moment: closing twice would leave the page.
  const isClosing = useRef(false)
  useEffect(() => {
    isClosing.current = false
  }, [location, blocker.state])

  function close(reason?: string) {
    // A click beside what was typed is often a mistake.
    if (reason === "outside-press" && hasChanges.current) return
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
    setHasChanges,
    question:
      blocker.state === "blocked"
        ? {
            stay: blocker.reset,
            leave: () => {
              // A form that is closing still holds what was typed.
              setHasChanges(false)
              blocker.proceed()
            },
          }
        : undefined,
  }
}

export type LeaveQuestion = ReturnType<typeof useOpened>["question"]
