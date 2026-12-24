import { useQuery } from "@tanstack/react-query"

import { api, dataOf } from "./client"
import { useSession } from "./session"

/** The profile of the member. A visitor has none. */
export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: ({ signal }) => dataOf(api.GET("/api/v1/users/me", { signal })),
    enabled: useSession() === "member",
  })
}
