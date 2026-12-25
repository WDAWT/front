import { afterEach, expect, test, vi } from "vitest"

import { api, dataOf } from "./client"

afterEach(() => {
  vi.unstubAllGlobals()
})

test("gives what the API answered", async () => {
  const fetch = vi.fn(async () => Response.json({ items: [], total: 3 }))
  vi.stubGlobal("fetch", fetch)

  const members = await dataOf(api.GET("/api/v1/users"))

  expect(members.total).toBe(3)
  expect(fetch).toHaveBeenCalledWith(
    expect.objectContaining({ url: "http://api.test/api/v1/users" })
  )
})

test.each([
  {
    failure: "a refusal of the API",
    fetch: async () =>
      Response.json({ code: "forbidden", message: "No." }, { status: 403 }),
    code: "forbidden",
  },
  {
    failure: "an error that does not come from the API",
    fetch: async () => new Response("<h1>Bad gateway</h1>", { status: 502 }),
    code: "unknown",
  },
  {
    failure: "an answer that is not JSON",
    fetch: async () => new Response("<h1>Maintenance</h1>"),
    code: "unknown",
  },
  {
    failure: "no answer at all",
    fetch: async () => Promise.reject(new TypeError("Failed to fetch")),
    code: "network",
  },
])("throws the code $code after $failure", async ({ fetch, code }) => {
  vi.stubGlobal("fetch", fetch)

  await expect(dataOf(api.GET("/api/v1/users"))).rejects.toMatchObject({
    name: "ApiError",
    code,
  })
})
