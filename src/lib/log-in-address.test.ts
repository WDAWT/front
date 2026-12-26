import { expect, test } from "vitest"

import { addressAfterLogIn, logInAddress } from "./log-in-address"

function after(next: string): string {
  return addressAfterLogIn(new URLSearchParams({ next }))
}

test("comes back to the page that was asked for, with what was open on it", () => {
  const address = logInAddress({
    pathname: "/me",
    search: "?edit=1&tab=stock",
    hash: "#health",
  })

  expect(address).toBe("/login?next=%2Fme%3Fedit%3D1%26tab%3Dstock%23health")
  expect(addressAfterLogIn(new URL(address, location.href).searchParams)).toBe(
    "/me?edit=1&tab=stock#health"
  )
})

test("goes to the home page when nothing was asked for", () => {
  expect(addressAfterLogIn(new URLSearchParams())).toBe("/")
})

test.each([
  "https://example.com",
  "//example.com",
  "/\\example.com",
  "\\\\example.com",
  "/\t/example.com",
  "/.//example.com",
  "/users/..//example.com",
  "javascript:alert(1)",
  " //example.com",
  "me",
  "",
])("never leaves the site: %j", (next) => {
  expect(after(next)).toBe("/")
})
