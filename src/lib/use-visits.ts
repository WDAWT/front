import { useSyncExternalStore } from "react"
import type { Location } from "react-router"

import type { Visit, Visits } from "./visits"

const STORAGE_KEY = "wdawt-visits"

type Known = { visits: Visits; index: number }

let known: Known = { visits: [], index: 0 }
const listeners = new Set<() => void>()

/** The entries that this tab went through, and the place of the one that is shown. */
export function useVisits(): Known {
  return useSyncExternalStore(onVisit, () => known)
}

/** A browser forgets the oldest entries of a tab: it keeps the last 50, and stays there if asked more. */
export function isStillThere(index: number): boolean {
  return index >= known.visits.length - window.history.length
}

/** For what is not a component. */
export function currentVisits(): Known {
  return known
}

/** The first page that the browser loads, or the same one again: then this tab remembers the others. */
export function startVisits(location: Location): void {
  const index = placeInHistory()
  const stored: (Visit | null)[] = JSON.parse(
    sessionStorage.getItem(STORAGE_KEY) ?? "[]"
  )
  const isReloaded = index > 0 && stored[index]?.key === location.key
  // A gap has no value in JSON.
  const visits = isReloaded ? stored.map((visit) => visit ?? undefined) : []
  remember(visits, index, location)
}

/** Goes with each page that the router shows after the first one. */
export function rememberVisit(location: Location, isNew: boolean): void {
  const index = placeInHistory()
  // Another way was taken: the entries that came after are lost.
  const visits = isNew ? known.visits.slice(0, index) : [...known.visits]
  remember(visits, index, location)
}

/** Someone else may come next. */
export function forgetVisits(): void {
  const visits: (Visit | undefined)[] = []
  visits[known.index] = known.visits[known.index]
  change({ visits, index: known.index })
}

function remember(
  visits: (Visit | undefined)[],
  index: number,
  { pathname, search, hash, key, state }: Location
): void {
  const before = visits[index]
  visits[index] = {
    path: pathname + search + hash,
    key,
    isAbove: state?.isFromPage,
    isLifted: state?.isLifted,
    // Its own tab, clicked again, takes its place without saying so.
    isStart:
      state?.isStart || (before?.isStart && pathOf(before.path) === pathname),
  }
  change({ visits, index })
}

function pathOf(address: string): string {
  return new URL(address, window.location.origin).pathname
}

function change(next: Known): void {
  known = next
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next.visits))
  for (const listener of listeners) listener()
}

function onVisit(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The router numbers its entries. */
function placeInHistory(): number {
  return window.history.state?.idx ?? 0
}
