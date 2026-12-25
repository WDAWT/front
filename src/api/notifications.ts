import { useInfiniteQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, ApiError, dataOf } from "./client"
import type { components } from "./schema"

export type Notification = components["schemas"]["NotificationResponse"]

const QUERY_KEY = ["notifications"]
const PAGE_SIZE = 20
/** The most that the API gives at once. */
const LARGEST_PAGE = 100
/** How many requests leave together when everything is marked as read. */
const AT_ONCE = 10

/** From the newest to the oldest. Asked again every 5 minutes, and when the window is shown again. */
export function useNotifications() {
  return useInfiniteQuery({
    queryKey: QUERY_KEY,
    queryFn: ({ pageParam: offset, signal }) =>
      readPage({ limit: PAGE_SIZE, offset }, signal),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.length * PAGE_SIZE
      return loaded < last.total ? loaded : undefined
    },
    select: ({ pages }) => {
      const all = pages.flatMap((page) => page.items)
      return {
        // A new one moves the others: one of them can come twice.
        items: [...new Map(all.map((each) => [each.id, each])).values()],
        unread: pages.at(-1)!.unread,
      }
    },
    refetchInterval: 5 * 60_000,
  })
}

/** Never fails: without an answer, the list keeps what it shows. */
export function refreshNotifications(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: QUERY_KEY })
}

export async function markRead(id: string) {
  await sendRead(id)
  await refreshNotifications()
}

/** The API has no route for it: one request for each, those that are not loaded too. */
export async function markAllRead() {
  const ids: string[] = []
  // All of them first: a page would move while the ones before it are marked as read.
  for (;;) {
    const page = await readPage({
      unread_only: true,
      limit: LARGEST_PAGE,
      offset: ids.length,
    })
    ids.push(...page.items.map(({ id }) => id))
    if (page.items.length === 0 || ids.length >= page.total) break
  }

  try {
    for (let start = 0; start < ids.length; start += AT_ONCE) {
      const group = ids.slice(start, start + AT_ONCE)
      await Promise.all(group.map((id) => sendRead(id).catch(ignoreDeleted)))
    }
  } finally {
    await refreshNotifications()
  }
}

export async function deleteNotification(id: string) {
  await dataOf(
    api.DELETE("/api/v1/notifications/{notification_id}", { params: of(id) })
  )
  await refreshNotifications()
}

type PageQuery = { unread_only?: boolean; limit: number; offset: number }

function readPage(query: PageQuery, signal?: AbortSignal) {
  return dataOf(api.GET("/api/v1/notifications", { params: { query }, signal }))
}

function sendRead(id: string) {
  return dataOf(
    api.PATCH("/api/v1/notifications/{notification_id}/read", {
      params: of(id),
    })
  )
}

/** Deleted in another tab in the meantime: there is nothing left to read. */
function ignoreDeleted(error: unknown) {
  if (!(error instanceof ApiError && error.code === "not_found")) throw error
}

function of(id: string) {
  return { path: { notification_id: id } }
}
