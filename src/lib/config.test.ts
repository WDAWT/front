import { expect, test } from "vitest"

import { readConfig } from "./config"

test("removes the slash at the end of the address", () => {
  const config = readConfig({
    apiUrl: "https://api.example.com/",
    version: "1",
  })

  expect(config).toEqual({ apiUrl: "https://api.example.com", version: "1" })
})

test("refuses a missing address", () => {
  expect(() => readConfig(undefined)).toThrow("/config.js")
  expect(() => readConfig({ apiUrl: "", version: "1" })).toThrow("/config.js")
})
