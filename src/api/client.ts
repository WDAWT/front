import createClient from "openapi-fetch"

import { readConfig } from "@/lib/config"

import type { paths } from "./schema"
import { fetchAsMember } from "./session"

/** Calls the API with its own types: `dataOf(api.GET("/api/v1/users"))`. */
export const api = createClient<paths>({
  baseUrl: readConfig().apiUrl,
  fetch: fetchAsMember,
})

/**
 * Why a call failed. The code is the one of the API, `network` when nothing answered, or `unknown`.
 * `errorKey` gives the message to show.
 */
export class ApiError extends Error {
  readonly code: string

  constructor(code: string, cause?: unknown) {
    super(`The API call failed: ${code}`, { cause })
    this.name = "ApiError"
    this.code = code
  }
}

/** Nothing has this address. The second code is for an address that nothing could have. */
export function isNotFound(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    (error.code === "not_found" || error.code === "validation_error")
  )
}

const OUTDATED = [
  "not_found",
  "forbidden",
  "feedback_locked",
  "votes_closed",
  "exercise_in_use",
]

/** The page shows something that is not there any more, or not like this: it must be refreshed. */
export function isOutdated(error: unknown): boolean {
  return error instanceof ApiError && OUTDATED.includes(error.code)
}

/** What the API answered. Throws an `ApiError` when it refused, or did not answer. */
export async function dataOf<Data>(
  call: Promise<{ data?: Data; error?: unknown; response: Response }>
): Promise<Exclude<Data, undefined>> {
  const { data, error, response } = await call.catch((cause: unknown) => {
    // What `fetch` throws when it got no answer.
    throw new ApiError(
      cause instanceof TypeError ? "network" : "unknown",
      cause
    )
  })
  if (!response.ok) throw new ApiError(codeOf(error), error)
  return data as Exclude<Data, undefined>
}

/** What to send a photo with: `api.PUT("…/image", { params, ...bodyOf(photo) })`. */
export function bodyOf(photo: Blob) {
  return {
    headers: { "Content-Type": photo.type },
    // The body is the file itself: the generated types only know texts.
    body: photo as unknown as string,
    bodySerializer: (body: string) => body,
  }
}

/** The body is `{"code": "…", "message": "…"}`, unless something else answered for the API. */
function codeOf(body: unknown): string {
  if (typeof body === "object" && body !== null && "code" in body) {
    return String(body.code)
  }
  return "unknown"
}
