import { useQuery } from "@tanstack/react-query"

import { api, dataOf } from "./client"

/** The profile of the member. Only for what a visitor does not see. */
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => dataOf(api.GET("/api/v1/users/me", { signal })),
  })
}
