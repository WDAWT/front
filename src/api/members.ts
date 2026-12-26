import { useInfiniteQuery, useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import { FEEDBACK_KEY } from "./feedback"
import type { components } from "./schema"

export type Supplement = components["schemas"]["SupplementResponse"]
export type Meal = components["schemas"]["MealResponse"]
export type Workout = components["schemas"]["WorkoutResponse"]
export type DietDay = components["schemas"]["DietDayResponse"]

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

/** To call when the name, the photo or the numbers of a member change. Never fails, and nobody waits for it. */
export function refreshMembers(): void {
  void queryClient.invalidateQueries({
    queryKey: ["members"],
    // Even when their page is closed: it must not open with the old ones.
    refetchType: "all",
  })
}

const LATEST = 3

/** The latest days of the members, except those of the one who looks. */
export function useLatestDietDays(
  exceptUserId?: string,
  { enabled = true } = {}
) {
  return useQuery({
    enabled,
    queryKey: ["latest-diet-days", exceptUserId],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/diet-days", {
          params: { query: { limit: LATEST, exclude_owner_id: exceptUserId } },
          signal,
        })
      ),
  })
}

/** Never fails, and nobody waits for it. */
export function refreshLatestDietDays(): void {
  void queryClient.invalidateQueries({
    queryKey: ["latest-diet-days"],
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

export function useMeals(userId: string, { enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: ["meals", userId],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/users/{user_id}/meals", {
          params: { path: { user_id: userId } },
          signal,
        })
      ),
  })
}

export function useWorkouts(userId: string, { enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: ["workouts", userId],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/users/{user_id}/workouts", {
          params: { path: { user_id: userId } },
          signal,
        })
      ),
  })
}

export function useDietDays(userId: string, { enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: ["diet-days", userId],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/users/{user_id}/diet-days", {
          params: { path: { user_id: userId } },
          signal,
        })
      ),
  })
}

/** After an admin deleted something there: a profile, its lists and their numbers. */
export async function refreshProfile(userId: string): Promise<void> {
  refreshMembers()
  refreshLatestDietDays()
  await Promise.all(
    ["profile", "supplements", "meals", "workouts", "diet-days"].map((name) =>
      queryClient.invalidateQueries({ queryKey: [name, userId] })
    )
  )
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
  queryClient.removeQueries({ queryKey: ["latest-diet-days"] })
  // Some of their posts are gone, and the others have no name any more.
  queryClient.removeQueries({ queryKey: FEEDBACK_KEY })
}
