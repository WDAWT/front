import { useQuery } from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import { refreshMySupplements } from "./my-supplements"
import type { components } from "./schema"

/** What was bought of a supplement. The API says "restock", and the site « achat ». */
export type Restock = components["schemas"]["RestockResponse"]

const queryKey = (supplementId: string) => ["restocks", supplementId]

/** From the latest to the oldest. */
export function useRestocks(supplementId: string) {
  return useQuery({
    queryKey: queryKey(supplementId),
    queryFn: ({ signal }) =>
      dataOf(
        api.GET("/api/v1/supplements/{supplement_id}/restocks", {
          params: { path: { supplement_id: supplementId } },
          signal,
        })
      ),
  })
}

export async function addRestock(
  supplementId: string,
  body: components["schemas"]["CreateRestockRequest"]
) {
  await dataOf(
    api.POST("/api/v1/supplements/{supplement_id}/restocks", {
      params: { path: { supplement_id: supplementId } },
      body,
    })
  )
  await refreshStock(supplementId)
}

export async function deleteRestock(supplementId: string, id: string) {
  await dataOf(
    api.DELETE("/api/v1/restocks/{restock_id}", {
      params: { path: { restock_id: id } },
    })
  )
  await refreshStock(supplementId)
}

/** The purchases, and what the API computes from them. Never fails. */
export async function refreshStock(supplementId: string): Promise<void> {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKey(supplementId) }),
    refreshMySupplements(),
  ])
}
