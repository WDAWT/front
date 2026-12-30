import { useInfiniteQuery, useQuery } from "@tanstack/react-query"
import { useEffect, useRef } from "react"

import { queryClient } from "@/lib/query-client"

import { api, ApiError, dataOf, isNotFound } from "./client"
import { MY_HEALTH_CHARTS } from "./my-health-charts"
import type { components } from "./schema"

/** How someone felt on a day, or during a week. */
export type HealthEntry = components["schemas"]["HealthEntryResponse"]
/** A day, or a week. */
export type HealthPeriod = HealthEntry["period"]
export type HealthFrequency = components["schemas"]["HealthFrequency"]
/** The days or the weeks that can be filled in now, each with its entry. The first one is now. */
export type HealthPeriods = components["schemas"]["HealthPeriodsResponse"]
/** `null` is no answer, which is not the same as 0. */
export type HealthAnswers = Omit<
  HealthEntry,
  "id" | "owner_id" | "period" | "starts_on"
>

type Page = components["schemas"]["HealthEntriesPage"]

const MINE_KEY = ["my-health"]
const PERIODS_KEY = [...MINE_KEY, "periods"]
const ENTRY_KEY = ["health-entry"]
const PAGE_SIZE = 12

/**
 * What someone else shared is not kept once nothing shows it: they may have made it private since,
 * and it must not show again while the API answers.
 */
const NOT_KEPT = { gcTime: 0 }

/** Yours, shared or not. */
export function useMyHealthEntries() {
  return useEntries([...MINE_KEY, "list"], (query, signal) =>
    dataOf(
      api.GET("/api/v1/users/me/health-entries", { params: { query }, signal })
    )
  )
}

/** Those of someone else. When they keep them private, that is all we know. */
export function useHealthEntries(userId: string, { enabled = true } = {}) {
  return useEntries(
    ["health", userId],
    (query, signal) =>
      dataOf(
        api.GET("/api/v1/users/{user_id}/health-entries", {
          params: { path: { user_id: userId }, query },
          signal,
        })
      ).catch((error: unknown) => {
        // An answer like the others: it takes the place of what could be read before.
        if (error instanceof ApiError && error.code === "health_private") {
          return { items: [], total: 0, isPrivate: true }
        }
        throw error
      }),
    { enabled, ...NOT_KEPT }
  )
}

/** From the newest to the oldest, one page after the other. With how many there are. */
function useEntries(
  queryKey: string[],
  read: (
    query: { limit: number; offset: number },
    signal: AbortSignal
  ) => Promise<Page & { isPrivate?: boolean }>,
  options?: { enabled: boolean; gcTime: number }
) {
  return useInfiniteQuery({
    ...options,
    queryKey,
    queryFn: ({ pageParam: offset, signal }) =>
      read({ limit: PAGE_SIZE, offset }, signal),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.length * PAGE_SIZE
      return loaded < last.total ? loaded : undefined
    },
    select: ({ pages }) => {
      const entries = pages.flatMap((page) => page.items)
      return {
        // A new one between two pages moves the others: one of them can come twice.
        items: [...new Map(entries.map((each) => [each.id, each])).values()],
        total: pages.at(-1)!.total,
        isPrivate: pages.some(({ isPrivate }) => isPrivate),
      }
    },
  })
}

/**
 * One of them, from its address. It is only asked for when the list does not have it, once the list
 * is there. Nothing when it does not exist, or when it is private: the API does not say which.
 */
export function useHealthEntry(
  id: string | null,
  list: HealthEntry[] | undefined
) {
  const listed = list?.find((entry) => entry.id === id)
  const { data, error } = useQuery({
    ...NOT_KEPT,
    enabled: id !== null && list !== undefined && !listed,
    queryKey: [...ENTRY_KEY, id],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/health-entries/{entry_id}", {
          params: of(id!),
          signal,
        })
      ),
  })
  if (listed) return { entry: listed, error: null, isGone: false }
  return isNotFound(error)
    ? { entry: undefined, error: null, isGone: true }
    : { entry: data, error, isGone: false }
}

/** What you can fill in. It changes at midnight, on a page that stays open: `today` says when. */
export function useHealthPeriods(today: string) {
  const query = useQuery({
    queryKey: PERIODS_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/health-periods", { signal })),
  })

  const { refetch } = query
  const lastDay = useRef(today)
  useEffect(() => {
    if (lastDay.current === today) return
    lastDay.current = today
    void refetch()
  }, [today, refetch])
  return query
}

/** How many you wrote, whoever can read them. */
export async function countMyHealthEntries(): Promise<number> {
  const { total } = await dataOf(
    api.GET("/api/v1/users/me/health-entries", {
      params: { query: { limit: 1 } },
    })
  )
  return total
}

/** After one was filled in, changed or deleted. Never fails: without an answer, the page stays. */
export async function refreshMyHealth(): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: MINE_KEY,
      // Even when no page shows them: the home page must not open with the old ones.
      refetchType: "all",
    }),
    queryClient.invalidateQueries({ queryKey: ENTRY_KEY }),
    queryClient.invalidateQueries({ queryKey: MY_HEALTH_CHARTS }),
  ])
}

/** Days take the place of weeks, or the other way round: the old ones must not show at all. */
export function forgetHealthPeriods(): void {
  queryClient.removeQueries({ queryKey: PERIODS_KEY })
}

export function addHealthEntry(
  body: Pick<HealthEntry, "period" | "starts_on"> & HealthAnswers
) {
  return dataOf(api.POST("/api/v1/health-entries", { body }))
}

/** Only what changes. */
export function editHealthEntry(id: string, body: Partial<HealthAnswers>) {
  return dataOf(
    api.PATCH("/api/v1/health-entries/{entry_id}", { params: of(id), body })
  )
}

export function deleteHealthEntry(id: string) {
  return dataOf(
    api.DELETE("/api/v1/health-entries/{entry_id}", { params: of(id) })
  )
}

function of(id: string) {
  return { path: { entry_id: id } }
}
