import { expect, test } from "vitest"

import { inOrder, move } from "./order"

const items = ["a", "b", "c", "d"].map((id) => ({ id }))
const idsOf = (list: { id: string }[]) => list.map(({ id }) => id).join("")

test.each([
  [[], "abcd"],
  [["d", "c", "b", "a"], "dcba"],
  // One was added elsewhere, and one was deleted.
  [["c", "x", "a"], "cabd"],
])("in the order of %j: %s", (ids, expected) => {
  expect(idsOf(inOrder(items, ids))).toBe(expected)
})

test.each([
  [0, 1, "bacd"],
  [3, 2, "abdc"],
  [0, 3, "bcda"],
])("from %d to %d: %s", (from, to, expected) => {
  expect(idsOf(move(items, from, to))).toBe(expected)
})
