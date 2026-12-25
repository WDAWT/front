import { expect, test } from "vitest"

import { lowerFirst, upperFirst } from "./text"

test.each([
  ["kéfir", "Kéfir"],
  ["œuf dur", "Œuf dur"],
  ["", ""],
])("« %s » becomes « %s », and comes back", (small, capital) => {
  expect(upperFirst(small)).toBe(capital)
  expect(lowerFirst(capital)).toBe(small)
})
