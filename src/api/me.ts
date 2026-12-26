import { useQuery } from "@tanstack/react-query"

import { PHOTO_SIDES, shrinkPhoto } from "@/lib/photo"
import { queryClient } from "@/lib/query-client"

import { api, ApiError, bodyOf, dataOf } from "./client"
import { forgetHealthPeriods } from "./health"
import { refreshMembers } from "./members"
import type { components } from "./schema"
import { forgetSession, replaceTokens, useSession } from "./session"

export type Me = components["schemas"]["MyProfile"]

/** The two photos of a member, with the names of the API. */
export type ProfilePhoto = "avatar" | "background"

export const ME_KEY = ["me"]

/** The profile of the member. A visitor has none. */
export function useMe() {
  return useQuery({
    queryKey: ME_KEY,
    queryFn: ({ signal }) => dataOf(api.GET("/api/v1/users/me", { signal })),
    enabled: useSession() === "member",
  })
}

/** Only decides what the site shows. The API checks it again. */
export function isAdmin(me: Me | undefined): boolean {
  return me?.roles.includes("admin") ?? false
}

/** To call after a change. Never fails: without an answer, the page keeps what it shows. */
export function refreshMe(): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: ME_KEY })
}

export async function editMe(
  body: components["schemas"]["EditProfileRequest"]
): Promise<Me> {
  const me = await dataOf(api.PATCH("/api/v1/users/me", { body }))
  queryClient.setQueryData(ME_KEY, me)
  // Another answer can be on its way, and be older than this one.
  void refreshMe()
  if (body.username !== undefined) refreshMembers()
  if (body.health_frequency !== undefined) forgetHealthPeriods()
  return me
}

export async function sendProfilePhoto(name: ProfilePhoto, file: File) {
  const photo = await shrinkPhoto(file, PHOTO_SIDES[name]).catch((cause) => {
    // The API would refuse this file for the same reason.
    throw new ApiError("invalid_image", cause)
  })
  await dataOf(api.PUT(`/api/v1/users/me/${name}`, bodyOf(photo)))
  await refreshMyCard()
}

export async function removeProfilePhoto(name: ProfilePhoto) {
  await dataOf(api.DELETE(`/api/v1/users/me/${name}`))
  await refreshMyCard()
}

/** To call when a photo changes, or how many supplements, meals or days there are. */
export async function refreshMyCard(): Promise<void> {
  refreshMembers()
  await refreshMe()
}

/** Logs the other devices out. This one stays. */
export async function changePassword(
  body: components["schemas"]["ChangePasswordRequest"]
) {
  await replaceTokens(
    await dataOf(api.PUT("/api/v1/users/me/password", { body }))
  )
}

/** Deletes the account and all it holds, then leads to the members, as a visitor. */
export async function deleteMe() {
  await dataOf(api.DELETE("/api/v1/users/me"))
  await forgetSession()
}
