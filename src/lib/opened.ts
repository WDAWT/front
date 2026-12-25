import { useCallback, useEffect, useRef } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router"

import { useLeaveQuestion } from "./use-leave-question"

// What is open above a profile is in its address, so that links and the Back button work:
// `?supplement=:id`, `?meal=:id` and `?day=:id` are sheets, `?add` is an empty form, `?edit=:id` a
// filled one and `?copy=:id` a filled one that creates something else.
const OPENED = [
  "supplement",
  "tab",
  "meal",
  "day",
  "add",
  "edit",
  "copy",
  "foods",
  "reorder",
]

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
export const mealLink = (id: string) => linkTo(`?meal=${id}`)
export const dayLink = (id: string) => linkTo(`?day=${id}`)
/** Above its day, which is still there once the meal is closed. */
export const mealOfDayLink = (dayId: string, mealId: string) =>
  linkTo(`?day=${dayId}&meal=${mealId}`)
export const editLink = (id: string) => linkTo(`?edit=${id}`)
export const copyLink = (id: string) => linkTo(`?copy=${id}`)
export const ADD_LINK = linkTo("?add")
export const FOODS_LINK = linkTo("?foods")
export const REORDER_LINK = linkTo("?reorder")

/** The tabs of your own profile. */
export type MyPage = "/me" | "/me/meals" | "/me/days"

/** The same link for one of your own pages, from any page. */
export function onMyPage(
  link: ReturnType<typeof linkTo>,
  page: MyPage,
  pathname: string
) {
  const isThere = pathname === page
  return {
    ...link,
    to: `${page}${link.to}`,
    // Elsewhere, closing what it opens must stay on your page.
    state: isThere ? link.state : undefined,
  }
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
  const question = useLeaveQuestion(() => hasChanges.current)
  const isAsking = question !== undefined

  // Going back takes a moment: closing twice would leave the page.
  const isClosing = useRef(false)
  useEffect(() => {
    isClosing.current = false
  }, [location, isAsking])

  function close(reason?: string) {
    // A click beside what was typed is often a mistake.
    if (reason === "outside-press" && hasChanges.current) return
    if (isClosing.current) return
    isClosing.current = true
    if (location.state?.isFromPage) {
      void navigate(-1)
    } else {
      const others = new URLSearchParams(parameters)
      if (others.has("day") && others.has("meal")) others.delete("meal")
      else for (const name of OPENED) others.delete(name)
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
    question: question && {
      stay: question.stay,
      leave: () => {
        // A form that is closing still holds what was typed.
        setHasChanges(false)
        question.leave()
      },
    },
  }
}
