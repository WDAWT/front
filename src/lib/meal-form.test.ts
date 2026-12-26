import { expect, test } from "vitest"

import demo from "../../design/demo.json"
import type { components } from "@/api/schema"

import {
  deletedFoods,
  deletedSupplements,
  mealFieldsOf,
  mealOf,
  mealProblem,
  mealTotals,
  type MealFields,
} from "./meal-form"

const MEALS = demo.meals[
  demo.me.id as keyof typeof demo.meals
] as components["schemas"]["MealResponse"][]
const CHICKEN = MEALS.find(({ name }) => name.startsWith("Poulet, riz"))!
const SKYR = MEALS.find(({ name }) => name.startsWith("Skyr"))!

test("a new meal starts empty", () => {
  expect(mealFieldsOf(undefined, "fr")).toEqual({
    name: "",
    description: "",
    foods: [],
    supplements: [],
  })
})

test("a meal goes to the form and back to the API", () => {
  const fields = mealFieldsOf(CHICKEN, "fr")
  expect(mealOf({ ...fields, name: `  ${fields.name} ` })).toEqual({
    name: CHICKEN.name,
    description: CHICKEN.description,
    foods: CHICKEN.foods.map(({ food, quantity }) => ({
      food_id: food.id,
      quantity,
    })),
    supplements: CHICKEN.supplements.map(({ supplement, quantity }) => ({
      supplement_id: supplement.id,
      quantity,
    })),
  })
})

test("empty notes are no notes", () => {
  const fields = { ...mealFieldsOf(CHICKEN, "fr"), description: "  " }
  expect(mealOf(fields).description).toBeNull()
})

test.each([
  ["fr", 1250.5, "1250,5"],
  ["en", 1250.5, "1250.5"],
  ["fr", 200, "200"],
])("an amount in %s, %d, is written %s", (language, quantity, text) => {
  const [food] = CHICKEN.foods
  const meal = { ...CHICKEN, foods: [{ ...food, quantity }] }
  expect(mealFieldsOf(meal, language).foods[0].quantity).toBe(text)
})

test("the total is the one of the API", () => {
  for (const meal of [CHICKEN, SKYR]) {
    const totals = mealTotals(mealFieldsOf(meal, "fr"))
    expect(totals.energy_kcal).toBeCloseTo(meal.totals.energy_kcal, 2)
    expect(totals.protein).toBeCloseTo(meal.totals.protein, 2)
    expect(totals.has_unknown_fiber).toBe(meal.totals.has_unknown_fiber)
  }
})

test("the total follows what is typed, and leaves out what it cannot read", () => {
  const fields = mealFieldsOf(CHICKEN, "fr")
  const [first, ...others] = fields.foods
  const type = (quantity: string): MealFields => ({
    ...fields,
    foods: [{ ...first, quantity }, ...others],
  })
  const without = mealTotals({ ...fields, foods: others }).energy_kcal

  expect(mealTotals(type("100,0")).energy_kcal).toBeCloseTo(
    without + first.food.nutrition.energy_kcal
  )
  for (const quantity of ["", "0", "-2", "beaucoup", "1,2345"]) {
    expect(mealTotals(type(quantity)).energy_kcal).toBeCloseTo(without)
  }
})

test("a meal needs a food or a supplement, with an amount", () => {
  const { foods, supplements } = mealFieldsOf(CHICKEN, "fr")
  const wrong = { ...foods[0], quantity: "0" }

  expect(mealProblem({ foods: [], supplements: [] })).toBe("errors.empty_meal")
  expect(mealProblem({ foods, supplements: [] })).toBeUndefined()
  expect(mealProblem({ foods: [], supplements })).toBeUndefined()
  expect(mealProblem({ foods: [wrong], supplements })).toBe(
    "errors.invalid_amount"
  )
  expect(
    mealProblem({
      foods,
      supplements: [{ ...supplements[0], quantity: "deux" }],
    })
  ).toBe("errors.invalid_amount")
})

test("what was deleted elsewhere is found, once the list is known", () => {
  const { foods, supplements } = mealFieldsOf(CHICKEN, "fr")
  const mine = {
    food: { ...foods[0].food, owner_id: demo.me.id },
    quantity: "1",
  }
  const lines = [...foods, mine]
  expect(deletedFoods(lines, undefined)).toEqual([])
  expect(deletedFoods(lines, [mine.food])).toEqual([])
  // Those of the catalogue are never in the list.
  expect(deletedFoods(lines, [])).toEqual([foods.length])

  expect(supplements.length).toBeGreaterThan(0)
  const all = supplements.map(({ supplement }) => supplement)
  expect(deletedSupplements(supplements, undefined)).toEqual([])
  expect(deletedSupplements(supplements, all)).toEqual([])
  expect(deletedSupplements(supplements, all.slice(1))).toEqual([0])
})
