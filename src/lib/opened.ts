import type { UseQueryResult } from "@tanstack/react-query"
import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router"

import { useLatest } from "./use-latest"
import { useLeaveQuestion } from "./use-leave-question"
import { currentVisits } from "./use-visits"
import { pageUnder } from "./visits"

// What is open above a page is in its address, so that links and the Back button work:
// `?supplement=:id`, `?meal=:id`, `?workout=:id`, `?log=:id`, `?day=:id`, `?entry=:id` and
// `?post=:id` are sheets, `?add` is an empty form, `?edit=:id` a filled one, and `?copy=:id` a filled
// one that creates something else. `?validate=:id` says what was done of a workout, and
// `?edit-log=:id` corrects it, where `?edit=:id` is for the workout. `?chart=:id` sets up a chart.
const OPENED = [
  "supplement",
  "tab",
  "meal",
  "workout",
  "log",
  "day",
  "entry",
  "post",
  "add",
  "edit",
  "copy",
  "validate",
  "edit-log",
  "chart",
  "foods",
  "exercises",
  "reorder",
  "fix-email",
]

/** What opens above a sheet that is still there, by the name of this sheet. */
const ABOVE = { day: ["meal", "workout"], workout: ["log"] }

/** Those that open a form. */
const FORMS = ["add", "edit", "copy"]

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
/** A validated workout. */
export const logLink = (id: string) => linkTo(`?log=${id}`)
/** Above its workout, which is still there once it is closed. */
export const logOfWorkoutLink = (workoutId: string, logId: string) =>
  linkTo(`?workout=${workoutId}&log=${logId}`)
export const validateLink = (id: string) => linkTo(`?validate=${id}`)
export const editLogLink = (id: string) => linkTo(`?edit-log=${id}`)
export const editLink = (id: string) => linkTo(`?edit=${id}`)
export const copyLink = (id: string) => linkTo(`?copy=${id}`)
export const chartLink = (id: string) => linkTo(`?chart=${id}`)
export const ADD_LINK = linkTo("?add")
export const FOODS_LINK = linkTo("?foods")
export const EXERCISES_LINK = linkTo("?exercises")
export const REORDER_LINK = linkTo("?reorder")
export const FIX_EMAIL_LINK = linkTo("?fix-email")

/** The pages above which another one can open something. */
export type OpeningPage =
  | "/me"
  | "/me/meals"
  | "/me/workouts"
  | "/me/days"
  | "/me/health"
  | "/me/health/stats"
  | "/me/progress"
  | "/me/progress/history"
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
    // From elsewhere, closing what it opens goes back there.
    state: isThere ? link.state : { isLifted: true },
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

  /** Closes everything that is above the page, and goes back to the one that opened it. */
  function close(reason?: string) {
    if (back.current) return back.current(reason)
    // A click beside what was typed is often a mistake.
    if (reason === "outside-press" && hasChanges.current) return
    const { steps, pathname } = wayToPage()
    leave(steps, OPENED, pathname)
  }

  /** What the last window has in the address: without it, the one under it is there again. */
  function namesOfLast(): string[] {
    const under = Object.entries(ABOVE).find(([name]) => parameters.has(name))
    const above = under?.[1].filter((name) => parameters.has(name))
    return above?.length ? above : OPENED
  }

  /** Goes back to the window under it, such as the sheet of what a form edits. Otherwise, closes it. */
  function goBack() {
    const isAbove = location.state?.isFromPage || location.state?.isLifted
    leave(isAbove ? 1 : 0, namesOfLast())
  }

  /**
   * After an answer: nothing is lost any more. The window under it comes back, and the page stays,
   * even when another one opened it. Someone may have closed it, or gone, before.
   */
  function closeSaved() {
    if (visit.current !== location.key) return
    setHasChanges(false)
    leave(location.state?.isFromPage ? 1 : 0, namesOfLast())
  }

  /** The same, with something else in the place of what was saved. */
  function replaceSaved(link: ReturnType<typeof linkTo>) {
    if (visit.current !== location.key || isClosing.current) return
    setHasChanges(false)
    isClosing.current = true
    void navigate(link.to, {
      replace: true,
      preventScrollReset: true,
      // Another page may have opened it: from now on, this one stays.
      state: { isFromPage: location.state?.isFromPage },
    })
  }

  /** So many entries before this one or, without any, this one without these. */
  function leave(steps: number, names: string[], pathname = location.pathname) {
    if (isClosing.current) return
    isClosing.current = true
    if (steps > 0) {
      void navigate(-steps)
    } else {
      const others = new URLSearchParams(parameters)
      for (const name of names) others.delete(name)
      void navigate(
        { pathname, search: `${others}` },
        { replace: true, preventScrollReset: true }
      )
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
    /** Something of this page opened it: closing it goes one step back. */
    isAbove: Boolean(location.state?.isFromPage),
    tab,
    showTab,
    close,
    goBack,
    closeSaved,
    replaceSaved,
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
 * How many entries are above the page, which can be another one than this one. Without any, this
 * entry becomes the page.
 */
function wayToPage(): { steps: number; pathname?: string } {
  const { visits, index } = currentVisits()
  const page = pageUnder(visits, index)
  const { pathname, searchParams } = new URL(
    visits[page]?.path ?? "",
    window.location.origin
  )
  // A shared link opened a window at once: going back to it would open it again.
  return OPENED.some((name) => searchParams.has(name))
    ? { steps: 0, pathname }
    : { steps: index - page }
}

/** Everything that the API has is there: what is not in the list does not exist any more. */
export function isUpToDate({
  isSuccess,
  fetchStatus,
}: Pick<UseQueryResult, "isSuccess" | "fetchStatus">): boolean {
  return isSuccess && fetchStatus === "idle"
}

/**
 * For an address that opens nothing, because what it asks for was deleted, or cannot be done yet:
 * the page takes its place. Otherwise, closing the next window would go too far.
 */
export function useNothingOpened(isNothing: boolean, closeSaved: () => void) {
  const { key } = useLocation()
  const leave = useEffectEvent(closeSaved)
  useEffect(() => {
    if (isNothing) leave()
  }, [isNothing, key])
}

/**
 * The form that the address opens for one of these. While it closes, it is still there.
 *
 * Without `canAdd`, an empty one does not open. Some have their own names.
 */
export function useOpenedForm<Item extends { id: string }>(
  parameters: URLSearchParams,
  items: Item[],
  { canAdd = true, names = FORMS }: { canAdd?: boolean; names?: string[] } = {}
) {
  const action = names.find((name) => parameters.has(name))
  const id = parameters.get(action ?? "")
  const item = items.find((item) => item.id === id)
  const asked = action ? `${action} ${id}` : undefined

  const [openedKey, setOpenedKey] = useState<string>()
  // Something deleted elsewhere does not take away what is being typed. Its address opens nothing.
  const isOpen =
    (action === "add" && canAdd) ||
    item !== undefined ||
    (asked !== undefined && asked === openedKey)
  if (openedKey !== (isOpen ? asked : undefined)) {
    setOpenedKey(isOpen ? asked : undefined)
  }

  const key = useLatest(isOpen ? asked : undefined)
  const shown = useLatest(item)
  const [shownAction, shownId] = key?.split(" ") ?? []
  return {
    isOpen,
    /** The address asks for one that is not there. */
    isMissing: asked !== undefined && !isOpen,
    key,
    item: shown?.id === shownId ? shown : undefined,
    isCopy: shownAction === "copy",
  }
}
