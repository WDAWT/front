import { expect, test } from "vitest"

import { listText, lowerFirst, upperFirst } from "./text"

test.each([
  ["kéfir", "Kéfir"],
  ["œuf dur", "Œuf dur"],
  ["", ""],
])("« %s » becomes « %s », and comes back", (small, capital) => {
  expect(upperFirst(small)).toBe(capital)
  expect(lowerFirst(capital)).toBe(small)
})

test.each([
  ["fr", ["Journée ON"], "Journée ON"],
  ["fr", ["Journée ON", "Dimanche"], "Journée ON et Dimanche"],
  ["fr", ["ON", "OFF", "Dimanche"], "ON, OFF et Dimanche"],
  ["en", ["ON", "Sunday"], "ON and Sunday"],
])("in %s, %j is « %s »", (language, names, text) => {
  expect(listText(names, language)).toBe(text)
})
