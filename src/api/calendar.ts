import { useQuery } from "@tanstack/react-query"

import { api, dataOf, isNotFound } from "./client"
import type { components } from "./schema"

export type SharedCalendar = components["schemas"]["SharedCalendarResponse"]

const WHILE_WAITING = 5_000

/**
 * The calendar of a member, for whoever has its secret address: no need to log in.
 *
 * `isWaiting` asks again and again, until a calendar has read the address.
 */
export function useCalendar(token: string, isWaiting: boolean) {
  return useQuery({
    queryKey: ["calendar", token],
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/calendars/{token}", {
          params: { path: { token } },
          signal,
        })
      ),
    refetchInterval: ({ state }) =>
      isWaiting && !isNotFound(state.error) && WHILE_WAITING,
  })
}
