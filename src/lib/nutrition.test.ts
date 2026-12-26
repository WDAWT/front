import { afterAll, beforeAll, describe, expect, test } from "vitest"

import i18n, { type Language } from "./i18n"
import {
  atLeast,
  energyFigure,
  energyParts,
  energyText,
  foodValues,
  gramsFigure,
  gramsText,
  hasEnergy,
  nutritionText,
  supplementValues,
  totalOf,
  valuesAmount,
  type Nutrition,
} from "./nutrition"

const values = (
  energy_kcal: number,
  carbs: number,
  protein: number,
  fiber: number | null,
  fat: number
): Nutrition => ({ energy_kcal, carbs, protein, fiber, fat })

const RICE = values(155, 33.2, 3.31, 1.4, 0.7)
const CHICKEN = values(144, 0, 31.1, 0, 1.8)
const BEANS = values(29.4, 3, 2, 4, 0.17)
const WHEY = values(113, 1.5, 24, 0, 1.2)

const MEAL = [
  foodValues(RICE, 200),
  foodValues(CHICKEN, 150),
  foodValues(BEANS, 350),
]

let before: string
beforeAll(async () => {
  before = i18n.language
  await i18n.changeLanguage("fr")
})
afterAll(() => i18n.changeLanguage(before))

/** Spaces that do not break, as people see them. */
const seen = (text: string) => text.replace(/\s/g, " ")

test.each([
  ["rice", MEAL[0], "310", "66,4 g", "6,6 g", "2,8 g", "1,4 g"],
  ["chicken", MEAL[1], "216", "0 g", "46,7 g", "0 g", "2,7 g"],
  ["beans", MEAL[2], "103", "10,5 g", "7 g", "14 g", "0,6 g"],
])("the line of %s", (_, line, energy, ...grams) => {
  expect(energyFigure(line.energy_kcal, i18n)).toBe(energy)
  expect(
    [line.carbs, line.protein, line.fiber, line.fat].map((value) =>
      seen(gramsFigure(value, i18n))
    )
  ).toEqual(grams)
})

test("the total of a meal is rounded once", () => {
  const total = totalOf(MEAL)

  expect(seen(energyText(total.energy_kcal, i18n))).toBe("629 kcal")
  expect(
    [total.carbs, total.protein, total.fiber, total.fat].map((value) =>
      seen(gramsText(value, i18n))
    )
  ).toEqual(["77 g", "60 g", "17 g", "4,7 g"])
  expect(total.has_unknown_fiber).toBe(false)
})

test("rounded figures are never added", () => {
  const half = values(0.4, 0, 0, 0, 0)

  expect(energyFigure(totalOf([half, half]).energy_kcal, i18n)).toBe("1")
})

test.each([
  ["scoop", 2, 226, 48],
  ["capsule", 1, 113, 24],
  ["gram", 30, 33.9, 7.2],
  ["milliliter", 200, 226, 48],
] as const)("a supplement in %s", (unit, quantity, energy, protein) => {
  const given = supplementValues(WHEY, unit, quantity)

  expect(given.energy_kcal).toBeCloseTo(energy)
  expect(given.protein).toBeCloseTo(protein)
})

describe("unknown fibre", () => {
  const sauce = values(43, 6, 1.3, null, 1.5)

  test("stays unknown in its line", () => {
    expect(foodValues(sauce, 100).fiber).toBeNull()
    expect(gramsFigure(null, i18n)).toBe("–")
  })

  test("counts for nothing in the total, which says so", () => {
    const total = totalOf([...MEAL, sauce])

    expect(total.fiber).toBeCloseTo(16.8)
    expect(total.has_unknown_fiber).toBe(true)
    expect(
      seen(atLeast(gramsText(total.fiber, i18n), total.has_unknown_fiber, i18n))
    ).toBe("≥ 17 g")
  })

  test("goes from the total of a meal to the one of its day", () => {
    const day = totalOf([totalOf([sauce]), totalOf(MEAL)])

    expect(day.has_unknown_fiber).toBe(true)
    expect(totalOf([totalOf(MEAL)]).has_unknown_fiber).toBe(false)
  })
})

test("known fibre is not « at least »", () => {
  expect(atLeast("17 g", false, i18n)).toBe("17 g")
})

test.each<[Language, number, string]>([
  ["fr", 2067.4, "2 067 kcal"],
  ["en", 2067.4, "2,067 kcal"],
  ["fr", 0, "0 kcal"],
])("in %s, %d is « %s »", async (language, energy, text) => {
  await i18n.changeLanguage(language)

  expect(seen(energyText(energy, i18n))).toBe(text)
  await i18n.changeLanguage("fr")
})

test.each([
  [9.96, "10 g"],
  [9.94, "9,9 g"],
  [10.4, "10 g"],
  [10.5, "11 g"],
  // Computers write it a little under its half.
  [1.005 * 100 - 90, "11 g"],
  [0.04, "0 g"],
])("in a total, %d is « %s »", (value, text) => {
  expect(seen(gramsText(value, i18n))).toBe(text)
})

test("each part of the capsule grows with the calories that it brings", () => {
  expect(energyParts({ carbs: 10, protein: 5, fat: 2 })).toEqual([
    { part: "carbs", kcal: 40 },
    { part: "protein", kcal: 20 },
    { part: "fat", kcal: 18 },
  ])
  expect(energyParts({ carbs: 0, protein: 5, fat: 0 })).toEqual([
    { part: "protein", kcal: 20 },
  ])
  expect(energyParts({ carbs: 0, protein: 0, fat: 0 })).toEqual([])
})

test("a total without calories has nothing to show", () => {
  expect(hasEnergy(totalOf([]))).toBe(false)
  expect(hasEnergy(totalOf(MEAL))).toBe(true)
})

test("a supplement says what one unit brings", () => {
  expect(seen(nutritionText(WHEY, "scoop", i18n))).toBe(
    "113 kcal, 24 g de protéines, 1,5 g de glucides, 1,2 g de lipides par dose"
  )
  expect(seen(nutritionText(WHEY, "gram", i18n))).toMatch(/pour 100 g$/)
})

test.each([
  ["scoop", "1 dose"],
  ["capsule", "1 gélule"],
  ["gram", "100 g"],
  ["milliliter", "100 ml"],
] as const)("the values of a %s are for %s", (unit, amount) => {
  expect(seen(valuesAmount(unit, i18n))).toBe(amount)
})
