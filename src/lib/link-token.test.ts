import { expect, test } from "vitest"

import { linkWithToken, tokenOf } from "./link-token"

test.each([
  ["#token=aZ09_-x", "aZ09_-x"],
  ["#token=abc&other=1", "abc"],
  ["#token=", undefined],
  ["#other=abc", undefined],
  ["#", undefined],
  ["", undefined],
])("%s holds %s", (hash, token) => {
  expect(tokenOf(hash)).toBe(token)
})

test("the link of a token holds it whole", () => {
  const link = linkWithToken("/calendar", "aZ09_-+&x")
  expect(link).toMatch(/^\/calendar#token=/)
  expect(tokenOf(new URL(link, "https://wdawt.test").hash)).toBe("aZ09_-+&x")
})
