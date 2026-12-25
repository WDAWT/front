import { useQuery } from "@tanstack/react-query"

import { PHOTO_SIDES, shrinkPhoto } from "@/lib/photo"
import { queryClient } from "@/lib/query-client"

import { api, ApiError, dataOf } from "./client"
import type { components } from "./schema"

export type MySupplement = components["schemas"]["MySupplement"]

const QUERY_KEY = ["my-supplements"]

/** Those of the member, with what is left of them. */
export function useMySupplements() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/supplements", { signal })),
  })
}

/** To call after a change. Never fails: without an answer, the page keeps what it shows. */
export function refreshMySupplements(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: QUERY_KEY })
}

/** The page shows something that is not there any more: it must be refreshed. */
export function isOutdated(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "not_found" || error.code === "forbidden")
  )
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
      headers: { "Content-Type": photo.type },
      // The body is the file itself: the generated types only know texts.
      body: photo as unknown as string,
      bodySerializer: (body) => body,
    })
  )
}

export function removePhoto(id: string) {
  return dataOf(
    api.DELETE("/api/v1/supplements/{supplement_id}/image", { params: of(id) })
  )
}

function of(id: string) {
  return { path: { supplement_id: id } }
}
