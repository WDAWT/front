import createClient from "openapi-fetch"

import { readConfig } from "@/lib/config"

import type { paths } from "./schema"

/** Calls the API with its own types: `dataOf(api.GET("/api/v1/users"))`. */
export const api = createClient<paths>({
  baseUrl: readConfig().apiUrl,
  // Looked up at each call, so that tests can replace it.
  fetch: (request) => fetch(request),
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

/** What the API answered. Throws an `ApiError` when it refused, or did not answer. */
export async function dataOf<Data>(
  call: Promise<{ data?: Data; error?: unknown; response: Response }>
): Promise<Exclude<Data, undefined>> {
  const { data, error, response } = await call.catch((cause: unknown) => {
    // `fetch` only throws this one, and only when it got no answer.
    throw new ApiError(
      cause instanceof TypeError ? "network" : "unknown",
      cause
    )
  })
  if (!response.ok) throw new ApiError(codeOf(error), error)
  return data as Exclude<Data, undefined>
}

/** The body is `{"code": "…", "message": "…"}`, unless something else answered for the API. */
function codeOf(body: unknown): string {
  if (typeof body === "object" && body !== null && "code" in body) {
    return String(body.code)
  }
  return "unknown"
}
