import { useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import type { components } from "./schema"
import { useSession } from "./session"

const QUERY_KEY = ["me"]

/** The profile of the member. A visitor has none. */
export function useMe() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) => dataOf(api.GET("/api/v1/users/me", { signal })),
    enabled: useSession() === "member",
  })
}

export async function editMe(
  body: components["schemas"]["EditProfileRequest"]
) {
  const me = await dataOf(api.PATCH("/api/v1/users/me", { body }))
  queryClient.setQueryData(QUERY_KEY, me)
}
