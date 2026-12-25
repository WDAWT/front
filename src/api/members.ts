import { useInfiniteQuery, useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, ApiError, dataOf } from "./client"
import type { components } from "./schema"

export type Supplement = components["schemas"]["SupplementResponse"]

const PAGE_SIZE = 48

/** Every member, one page after the other. */
export function useMembers() {
  return useInfiniteQuery({
    queryKey: ["members"],
    queryFn: ({ pageParam: offset, signal }) =>
      dataOf(
        api.GET("/api/v1/users", {
          params: { query: { limit: PAGE_SIZE, offset } },
          signal,
        })
      ),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.length * PAGE_SIZE
      return loaded < last.total ? loaded : undefined
    },
    select: ({ pages }) => {
      const members = pages.flatMap((page) => page.items)
      return {
        // Someone who signs up between two pages moves the others: one of them can come twice.
        items: [...new Map(members.map((user) => [user.id, user])).values()],
        total: pages.at(-1)!.total,
      }
    },
  })
}

/** To call when the name or the photo of a member changes. Never fails, and nobody waits for it. */
export function refreshMembers(): void {
  void queryClient.invalidateQueries({
    queryKey: ["members"],
    // Even when their page is closed: it must not open with the old ones.
    refetchType: "all",
  })
}

export function useProfile(userId: string) {
  return useQuery({
    queryKey: ["profile", userId],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/users/{user_id}", {
          params: { path: { user_id: userId } },
          signal,
        })
      ),
  })
}

export function useSupplements(userId: string) {
  return useQuery({
    queryKey: ["supplements", userId],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/users/{user_id}/supplements", {
          params: { path: { user_id: userId } },
          signal,
        })
      ),
  })
}

/** Only an admin can. It also deletes everything that this member added. */
export async function deleteMember(userId: string) {
  await dataOf(
    api.DELETE("/api/v1/users/{user_id}", {
      params: { path: { user_id: userId } },
    })
  )
  // The list is asked again when it opens: nobody must see them there before the answer.
  queryClient.removeQueries({ queryKey: ["members"] })
}

/** Nobody has this address. The second code is for an address that no account could have. */
export function isNotFound(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "not_found" || error.code === "validation_error")
  )
}
