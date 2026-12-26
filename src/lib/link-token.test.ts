import { expect, test } from "vitest"

import { tokenOf } from "./link-token"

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
