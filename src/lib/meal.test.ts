import { afterAll, beforeAll, expect, test } from "vitest"

import demo from "../../design/demo.json" with { type: "json" }
import i18n, { type Language } from "./i18n"
import {
  foodWeight,
  mealsWithFood,
  mealsWithSupplement,
  mealText,
} from "./meal"

const meals = demo.meals["b77d1e92-1b9b-4ce3-bc0e-5c133f634d5d"] as Parameters<
  typeof mealsWithFood
>[0]
const withSupplements = meals.find(({ foods }) => foods.length === 0)!
const [withFoods] = meals

let before: string
beforeAll(() => void (before = i18n.language))
afterAll(() => i18n.changeLanguage(before))

test.each<[Language, string, string]>([
  ["fr", "Seulement des compléments", "Plus rien dedans"],
  ["en", "Supplements only", "Nothing left in it"],
])(
  "in %s, a meal without food says what it holds",
  async (language, onlySupplements, empty) => {
    await i18n.changeLanguage(language)

    expect(mealText(withSupplements, i18n)).toBe(onlySupplements)
    expect(mealText({ foods: [], supplements: [] }, i18n)).toBe(empty)
  }
)

test("a meal names its foods in a few words", async () => {
  await i18n.changeLanguage("fr")

  expect(mealText(withFoods, i18n)).toBe(
    "Flocons d'avoine, lait demi-écrémé, banane, myrtille"
  )
})

test("the weight of a meal adds up its foods", () => {
  const quantities = withFoods.foods.map(({ quantity }) => quantity)

  expect(foodWeight(withFoods)).toBe(
    quantities.reduce((total, quantity) => total + quantity)
  )
  expect(foodWeight(withSupplements)).toBe(0)
})

test("finds the meals that hold a food or a supplement", () => {
  const [{ food }] = withFoods.foods
  const [{ supplement }] = withSupplements.supplements

  expect(mealsWithFood(meals, food.id)).toContain(withFoods)
  expect(mealsWithFood(meals, food.id)).not.toContain(withSupplements)
  expect(mealsWithSupplement(meals, supplement.id)).toContain(withSupplements)
  expect(mealsWithSupplement(meals, "unknown")).toEqual([])
})
