import { afterAll, beforeAll, expect, test } from "vitest"

import demo from "../../design/demo.json" with { type: "json" }
import { daySummary, nextMeal, supplementsOf } from "./diet-day"
import i18n, { type Language } from "./i18n"

const [ON] = demo.dietDays["b77d1e92-1b9b-4ce3-bc0e-5c133f634d5d"]
const meals = ON.meals as Parameters<typeof daySummary>[0]

let before: string
beforeAll(() => void (before = i18n.language))
afterAll(() => i18n.changeLanguage(before))

test.each<[Language, number, string]>([
  ["fr", 5, "5 repas, de 08:00 à 22:30"],
  ["fr", 1, "1 repas, à 08:00"],
  ["fr", 0, "Aucun repas"],
  ["en", 5, "5 meals, 8:00\u00a0AM to 10:30\u00a0PM"],
  ["en", 1, "1 meal, at 8:00\u00a0AM"],
  ["en", 0, "No meals"],
])("in %s, a day of %i is « %s »", async (language, count, text) => {
  await i18n.changeLanguage(language)

  expect(daySummary(meals.slice(0, count), i18n)).toBe(text)
})

test("a supplement taken twice in a day comes once", () => {
  const names = supplementsOf(meals).map(({ name }) => name)

  expect(names).toEqual([
    "Vitamine D3",
    "Créatine monohydrate",
    "Oméga-3",
    "Whey native vanille",
    "Magnésium bisglycinate",
    "Zinc",
  ])
})

test.each([
  ["00:00", "08:00"],
  ["08:00", "08:00"],
  ["08:01", "12:00"],
  ["14:30", "16:00"],
  ["22:31", undefined],
])("at %s, the next meal is at %s", (clock, time) => {
  expect(nextMeal(meals, clock)?.time).toBe(time)
})
