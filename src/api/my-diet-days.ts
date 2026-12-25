import { useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import type { components } from "./schema"

const QUERY_KEY = ["my-diet-days"]

/**
 * In the order that the member chose. The first one opens on the home page.
 *
 * Without `subscribed`, a component that has no use for it yet does not load it. With `enabled`, it
 * would also stop its refresh.
 */
export function useMyDietDays({ subscribed = true } = {}) {
  return useQuery({
    subscribed,
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/diet-days", { signal })),
  })
}

/** Never fails: without an answer, the page keeps what it shows. */
export function refreshMyDietDays(): Promise<void> {
  return queryClient.invalidateQueries({
    queryKey: QUERY_KEY,
    // Even when no page shows them: the home page must not open with the old ones.
    refetchType: "all",
  })
}

export function addDietDay(
  body: components["schemas"]["CreateDietDayRequest"]
) {
  return dataOf(api.POST("/api/v1/diet-days", { body }))
}

export function editDietDay(
  id: string,
  body: components["schemas"]["EditDietDayRequest"]
) {
  return dataOf(
    api.PATCH("/api/v1/diet-days/{diet_day_id}", { params: of(id), body })
  )
}

/** An admin can also delete those of others. */
export function deleteDietDay(id: string) {
  return dataOf(
    api.DELETE("/api/v1/diet-days/{diet_day_id}", { params: of(id) })
  )
}

/** All of them, from the first to the last. */
export async function reorderDietDays(ids: string[]) {
  await dataOf(
    api.PUT("/api/v1/users/me/diet-days/order", {
      body: { diet_day_ids: ids },
    })
  )
}

function of(id: string) {
  return { path: { diet_day_id: id } }
}
