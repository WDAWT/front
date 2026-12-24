import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { App } from "./App"

beforeEach(() => {
  window.wdawt = { apiUrl: "http://api.test", version: "1.2.3" }
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test("shows both versions when the API answers", async () => {
  const fetch = vi.fn(async () =>
    Response.json({ status: "ok", version: "4.5.6" })
  )
  vi.stubGlobal("fetch", fetch)

  render(<App />)

  expect(await screen.findByText("4.5.6")).toBeTruthy()
  expect(screen.getByText("1.2.3")).toBeTruthy()
  expect(fetch).toHaveBeenCalledWith(
    "http://api.test/health/live",
    expect.anything()
  )
})

test.each([
  ["does not answer", async () => Promise.reject(new TypeError("network"))],
  ["answers with an error", async () => new Response(null, { status: 503 })],
])("says so when the API %s", async (_, answer) => {
  vi.stubGlobal("fetch", vi.fn(answer))

  render(<App />)

  expect(await screen.findByText("Injoignable")).toBeTruthy()
})
