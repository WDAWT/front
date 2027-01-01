import { useQuery } from "@tanstack/react-query"

import { PHOTO_SIDES, shrinkPhoto } from "@/lib/photo"
import { queryClient } from "@/lib/query-client"

import { api, bodyOf, dataOf } from "./client"
import type { components } from "./schema"

export type MySupplement = components["schemas"]["MySupplement"]

const QUERY_KEY = ["my-supplements"]

/** Those of the member, with what is left of them. */
export function useMySupplements({ enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/supplements", { signal })),
  })
}

/** To call after a change. Never fails: without an answer, the page keeps what it shows. */
export function refreshMySupplements(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: QUERY_KEY })
}

export function addSupplement(
  body: components["schemas"]["CreateSupplementRequest"]
) {
  return dataOf(api.POST("/api/v1/supplements", { body }))
}

export function editSupplement(
  id: string,
  body: components["schemas"]["EditSupplementRequest"]
) {
  return dataOf(
    api.PATCH("/api/v1/supplements/{supplement_id}", { params: of(id), body })
  )
}

/** An admin can also delete those of others. */
export function deleteSupplement(id: string) {
  return dataOf(
    api.DELETE("/api/v1/supplements/{supplement_id}", { params: of(id) })
  )
}

export async function sendPhoto(id: string, file: File) {
  const photo = await shrinkPhoto(file, PHOTO_SIDES.supplement)
  return dataOf(
    api.PUT("/api/v1/supplements/{supplement_id}/image", {
      params: of(id),
      ...bodyOf(photo),
    })
  )
}

/** The photo, or the image that was chosen: the automatic one takes its place. */
export function removeImage(id: string) {
  return dataOf(
    api.DELETE("/api/v1/supplements/{supplement_id}/image", { params: of(id) })
  )
}

function of(id: string) {
  return { path: { supplement_id: id } }
}
