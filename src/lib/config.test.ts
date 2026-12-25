import { expect, test } from "vitest"

import { readConfig } from "./config"

test("removes the slash at the end of the address", () => {
  const config = readConfig({ apiUrl: "https://api.example.com/" })

  expect(config).toEqual({ apiUrl: "https://api.example.com" })
})

test("refuses a missing address", () => {
  expect(() => readConfig({ apiUrl: "" })).toThrow("/config.js")
})
