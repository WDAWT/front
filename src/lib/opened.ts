import { useCallback, useEffect, useRef, useState } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router"

import { useLatest } from "./use-latest"
import { useLeaveQuestion } from "./use-leave-question"

// What is open above a page is in its address, so that links and the Back button work:
// `?supplement=:id`, `?meal=:id`, `?workout=:id`, `?day=:id`, `?entry=:id` and `?post=:id` are sheets,
// `?add` is an empty form, `?edit=:id` a filled one and `?copy=:id` a filled one that creates
// something else.
const OPENED = [
  "supplement",
  "tab",
  "meal",
  "workout",
  "day",
  "entry",
  "post",
  "add",
  "edit",
  "copy",
  "foods",
  "reorder",
  "fix-email",
]

/** Those that open a form. */
const FORMS = ["add", "edit", "copy"] as const

export type SheetTab = "details" | "stock"

/** A step of a form takes what would close its dialog, and gives it back when it ends. */
export type SetBack = (back: ((reason?: string) => void) | undefined) => void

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
export const workoutLink = (id: string) => linkTo(`?workout=${id}`)
export const dayLink = (id: string) => linkTo(`?day=${id}`)
export const entryLink = (id: string) => linkTo(`?entry=${id}`)
export const postLink = (id: string) => linkTo(`?post=${id}`)
/** Above its day, which is still there once the meal is closed. */
export const mealOfDayLink = (dayId: string, mealId: string) =>
  linkTo(`?day=${dayId}&meal=${mealId}`)
export const workoutOfDayLink = (dayId: string, workoutId: string) =>
  linkTo(`?day=${dayId}&workout=${workoutId}`)
export const editLink = (id: string) => linkTo(`?edit=${id}`)
export const copyLink = (id: string) => linkTo(`?copy=${id}`)
export const ADD_LINK = linkTo("?add")
export const FOODS_LINK = linkTo("?foods")
export const REORDER_LINK = linkTo("?reorder")
export const FIX_EMAIL_LINK = linkTo("?fix-email")

/** The pages above which another one can open something. */
export type OpeningPage =
  | "/me"
  | "/me/meals"
  | "/me/workouts"
  | "/me/days"
  | "/me/health"
  | "/settings"
  | "/feedback"
  | "/feedback/bugs"

/** The same link for one of these pages, from any page. */
export function onPage(
  link: ReturnType<typeof linkTo>,
  page: OpeningPage,
  pathname: string
) {
  const isThere = pathname === page
  return {
    ...link,
    to: `${page}${link.to}`,
    // Elsewhere, closing what it opens must stay on that page, seen from its top.
    state: isThere ? link.state : undefined,
    preventScrollReset: isThere,
  }
}

/** From a toast, which stays when the member goes on: the page is the one of the click. */
export function useOpenOnPage() {
  const navigate = useNavigate()
  return (link: ReturnType<typeof linkTo>, page: OpeningPage) => {
    const { to, ...options } = onPage(link, page, window.location.pathname)
    void navigate(to, options)
  }
}

/**
 * What is open, and how to close it.
 *
 * A form says with `setHasChanges` that something typed would be lost. Then nothing leaves it, not
 * even the Back button, before `question` has its answer. While it shows a step, only the Back
 * button leaves it.
 *
 * `hasPageChanges` tells the same about the page under it, which stays when something opens above.
 */
export function useOpened(hasPageChanges = () => false) {
  const location = useLocation()
  const navigate = useNavigate()
  const [parameters, setParameters] = useSearchParams()

  const hasChanges = useRef(false)
  const setHasChanges = useCallback((value: boolean) => {
    hasChanges.current = value
  }, [])
  // The router only knows one question at a time.
  const question = useLeaveQuestion(
    (isSamePage) => hasChanges.current || (!isSamePage && hasPageChanges())
  )
  const isAsking = question !== undefined

  // Going back takes a moment: closing twice would leave the page.
  const isClosing = useRef(false)
  const visit = useRef(location.key)
  useEffect(() => {
    isClosing.current = false
    visit.current = location.key
  }, [location, isAsking])

  const back = useRef<(reason?: string) => void>(undefined)
  const setBack: SetBack = useCallback((value) => {
    back.current = value
  }, [])

  function close(reason?: string) {
    closeThose(OPENED, reason)
  }

  /** After an answer: nothing is lost any more. Someone may have closed it, or gone, before. */
  function closeSaved() {
    if (visit.current !== location.key) return
    setHasChanges(false)
    close()
  }

  /** A meal or the workout of a day. The day under it stays open. */
  function closeAboveDay() {
    closeThose(["meal", "workout"])
  }

  function closeThose(names: string[], reason?: string) {
    if (back.current) return back.current(reason)
    // A click beside what was typed is often a mistake.
    if (reason === "outside-press" && hasChanges.current) return
    if (isClosing.current) return
    isClosing.current = true
    if (location.state?.isFromPage) {
      void navigate(-1)
    } else {
      const others = new URLSearchParams(parameters)
      for (const name of names) others.delete(name)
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
    closeSaved,
    closeAboveDay,
    setBack,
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

/**
 * The form that the address opens for one of these. While it closes, it is still there.
 *
 * Without `canAdd`, an empty one does not open.
 */
export function useOpenedForm<Item extends { id: string }>(
  parameters: URLSearchParams,
  items: Item[],
  { canAdd = true } = {}
) {
  const action = FORMS.find((name) => parameters.has(name))
  const id = parameters.get(action ?? "")
  const item = items.find((item) => item.id === id)
  const asked = action && `${action} ${id}`

  const [openedKey, setOpenedKey] = useState<string>()
  // Something deleted elsewhere does not take away what is being typed. Its address opens nothing.
  const isOpen =
    (action === "add" && canAdd) ||
    item !== undefined ||
    (!!asked && asked === openedKey)
  if (openedKey !== (isOpen ? asked : undefined)) {
    setOpenedKey(isOpen ? asked : undefined)
  }

  const key = useLatest(isOpen ? asked : undefined)
  const shown = useLatest(item)
  const [shownAction, shownId] = key?.split(" ") ?? []
  return {
    isOpen,
    key,
    item: shown?.id === shownId ? shown : undefined,
    isCopy: shownAction === "copy",
  }
}
