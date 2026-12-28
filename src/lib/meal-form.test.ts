import { describe, expect, test } from "vitest"

import demo from "../../design/demo.json"
import type { components } from "@/api/schema"

import {
  deletedFoods,
  deletedSupplements,
  foodAmount,
  foodLineOf,
  mealFieldsOf,
  mealOf,
  mealProblem,
  mealTotals,
  withUnit,
  type FoodLine,
  type MealFields,
} from "./meal-form"

const MEALS = demo.meals[
  demo.me.id as keyof typeof demo.meals
] as components["schemas"]["MealResponse"][]
const CHICKEN = MEALS.find(({ name }) => name.startsWith("Poulet, riz"))!
const SKYR = MEALS.find(({ name }) => name.startsWith("Skyr"))!
/** Two eggs of 60 g, 80 g of bread and half an avocado of 140 g. */
const EGGS = MEALS.find(({ name }) => name.startsWith("Œufs"))!
const EGG = EGGS.foods[0].food
const BREAD = EGGS.foods[1].food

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
      pieces: null,
    })),
    supplements: CHICKEN.supplements.map(({ supplement, quantity }) => ({
      supplement_id: supplement.id,
      quantity,
    })),
  })
})

test("a food that is counted keeps its pieces, and what they weigh", () => {
  const fields = mealFieldsOf(EGGS, "fr")
  expect(
    fields.foods.map(({ quantity, isCounted, pieceWeight }) => [
      quantity,
      isCounted,
      pieceWeight,
    ])
  ).toEqual([
    ["2", true, "60"],
    ["80", false, ""],
    ["0,5", true, "140"],
  ])
  expect(mealOf(fields).foods).toEqual(
    EGGS.foods.map(({ food, quantity, pieces }) => ({
      food_id: food.id,
      quantity,
      pieces,
    }))
  )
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
  for (const meal of [CHICKEN, SKYR, EGGS]) {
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

test("what the pieces weigh is needed too", () => {
  const line = { ...foodLineOf(EGG, "fr"), quantity: "3", isCounted: true }
  const problemWith = (pieceWeight: string) =>
    mealProblem({ foods: [{ ...line, pieceWeight }], supplements: [] })

  expect(problemWith("50")).toBeUndefined()
  for (const wrong of ["", "0", "lourd"]) {
    expect(problemWith(wrong)).toBe("errors.invalid_amount")
  }
  // It says nothing about a food that is weighed.
  const weighed = { ...line, isCounted: false, pieceWeight: "lourd" }
  expect(mealProblem({ foods: [weighed], supplements: [] })).toBeUndefined()
})

test.each([
  ["3", "50", 150],
  ["0,5", "136", 68],
  ["2", "8,2", 16.4],
  // Three decimals, like the API.
  ["1,5", "33,333", 50],
  // Too small for it, and too large.
  ["0,001", "0,1", undefined],
  ["9999999", "2", undefined],
])("%s pieces of %s g are %s g", (quantity, pieceWeight, amount) => {
  expect(foodAmount({ quantity, pieceWeight, isCounted: true })).toBe(amount)
})

describe("changing the unit of a food", () => {
  const typed = (line: FoodLine, quantity: string) => ({ ...line, quantity })
  const egg = foodLineOf(EGG, "fr")
  const saved = (quantity: number) =>
    mealFieldsOf(
      { ...EGGS, foods: [{ food: EGG, quantity, pieces: null }] },
      "fr"
    ).foods[0]

  test("a new one is weighed, and knows what a piece weighs", () => {
    expect(egg).toMatchObject({
      quantity: "100",
      isCounted: false,
      pieceWeight: "50",
    })
    expect(foodLineOf(BREAD, "fr").pieceWeight).toBe("")
  })

  test("« 3 », then « pièces »: three pieces", () => {
    const line = withUnit(typed(egg, "3"), true, "fr")
    expect(line).toMatchObject({ quantity: "3", isCounted: true })
    expect(foodAmount(line)).toBe(150)
  })

  test("what was not typed is converted, to one piece at least", () => {
    expect(withUnit(egg, true, "fr").quantity).toBe("2")
    expect(withUnit(saved(140), true, "fr").quantity).toBe("3")
    expect(withUnit(saved(10), true, "fr").quantity).toBe("1")
    expect(withUnit(foodLineOf(BREAD, "fr"), true, "fr").quantity).toBe("1")
    expect(withUnit(typed(egg, ""), true, "fr").quantity).toBe("1")
  })

  test("back to grams, it keeps what the pieces weigh", () => {
    const pieces = withUnit(egg, true, "fr")
    expect(withUnit(typed(pieces, "2,5"), false, "fr")).toMatchObject({
      quantity: "125",
      isCounted: false,
    })
    const heavier = { ...pieces, pieceWeight: "60" }
    expect(withUnit(heavier, false, "fr").quantity).toBe("120")
  })

  test.each([
    ["a weight that is no whole number of pieces", saved(140)],
    [
      "a food whose pieces have no weight",
      typed(foodLineOf(BREAD, "fr"), "80"),
    ],
    ["a weight that was just typed", typed(egg, "120")],
    ["half a piece", mealFieldsOf(EGGS, "fr").foods[2]],
    ["nothing", typed(egg, "")],
  ])("there and back without typing finds %s again", (_, line) => {
    const other = withUnit(line, !line.isCounted, "fr")
    expect(other.isCounted).toBe(!line.isCounted)
    const back = withUnit(other, line.isCounted, "fr")
    expect(back).toEqual(line)
    // As many times as one wants.
    const again = withUnit(back, !line.isCounted, "fr")
    expect(again.quantity).toBe(other.quantity)
    expect(withUnit(again, line.isCounted, "fr")).toEqual(line)
  })

  test("pieces that weigh nothing leave the grams as they were", () => {
    const bread = typed(foodLineOf(BREAD, "fr"), "80")
    const pieces = typed(withUnit(bread, true, "fr"), "2")
    expect(withUnit(pieces, false, "fr").quantity).toBe("80")
    const [eggs] = mealFieldsOf(EGGS, "fr").foods
    const unknown = { ...eggs, pieceWeight: "" }
    expect(withUnit(unknown, false, "fr").quantity).toBe("100")
  })

  test("the same unit changes nothing", () => {
    const line = typed(egg, "7")
    expect(withUnit(line, false, "fr")).toEqual(line)
  })
})

test("what was deleted elsewhere is found, once the list is known", () => {
  const { foods, supplements } = mealFieldsOf(CHICKEN, "fr")
  const mine = foodLineOf({ ...foods[0].food, owner_id: demo.me.id }, "fr")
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
