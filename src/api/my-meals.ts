import { useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import { refreshMyDietDays } from "./my-diet-days"
import type { components } from "./schema"

const QUERY_KEY = ["my-meals"]

/**
 * From the first created to the last.
 *
 * Without `subscribed`, a component that has no use for it yet does not load it. With `enabled`, it
 * would also stop its refresh.
 */
export function useMyMeals({ subscribed = true } = {}) {
  return useQuery({
    subscribed,
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/meals", { signal })),
  })
}

/**
 * To call when a meal changes, or something that it holds. Its days change with it.
 *
 * Never fails: without an answer, the page keeps what it shows.
 */
export async function refreshMyMeals(): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({
      queryKey: QUERY_KEY,
      // Even when no page shows them: the next one must not open with the old ones.
      refetchType: "all",
    }),
    refreshMyDietDays(),
  ])
}

export function addMeal(body: components["schemas"]["CreateMealRequest"]) {
  return dataOf(api.POST("/api/v1/meals", { body }))
}

export function editMeal(
  id: string,
  body: components["schemas"]["EditMealRequest"]
) {
  return dataOf(api.PATCH("/api/v1/meals/{meal_id}", { params: of(id), body }))
}

/** An admin can also delete those of others. */
export function deleteMeal(id: string) {
  return dataOf(api.DELETE("/api/v1/meals/{meal_id}", { params: of(id) }))
}

function of(id: string) {
  return { path: { meal_id: id } }
}
