import { expect, test } from "vitest"

import {
  areSameValues,
  energyProblem,
  nutritionFieldsOf,
  nutritionOf,
  nutritionProblem,
  type NutritionFields,
} from "./nutrition-form"

const EMPTY = nutritionFieldsOf(null, "fr")
const KEFIR: NutritionFields = {
  energy_kcal: "51",
  carbs: "4,5",
  protein: "3.3",
  fiber: "",
  fat: "2",
}
const FOOD = { isFor100: true, isRequired: true }
const WEIGHED = { isFor100: true, isRequired: false }
const COUNTED = { isFor100: false, isRequired: false }

test("the fields write numbers as people do", () => {
  const nutrition = {
    energy_kcal: 1250,
    carbs: 1.5,
    protein: 24,
    fiber: null,
    fat: 0,
  }

  expect(nutritionFieldsOf(nutrition, "fr")).toEqual({
    energy_kcal: "1250",
    carbs: "1,5",
    protein: "24",
    fiber: "",
    fat: "0",
  })
  expect(nutritionFieldsOf(nutrition, "en").carbs).toBe("1.5")
})

test("reads the comma and the point, and keeps fibre unknown", () => {
  expect(nutritionOf(KEFIR)).toEqual({
    energy_kcal: 51,
    carbs: 4.5,
    protein: 3.3,
    fiber: null,
    fat: 2,
  })
  expect(nutritionOf({ ...KEFIR, fiber: "0" })?.fiber).toBe(0)
  expect(nutritionOf(EMPTY)).toBeNull()
})

test("accepts what the API accepts", () => {
  expect(nutritionProblem(KEFIR, FOOD)).toBeUndefined()
  expect(nutritionProblem(EMPTY, COUNTED)).toBeUndefined()
  expect(
    nutritionProblem({ ...KEFIR, energy_kcal: "900", fat: "100" }, FOOD)
  ).toBeUndefined()
  // One dose of a gainer has more than what 100 g can hold.
  expect(
    nutritionProblem({ ...KEFIR, energy_kcal: "1200", carbs: "250" }, COUNTED)
  ).toBeUndefined()
})

test.each<[string, NutritionFields, typeof FOOD, string, string[]]>([
  [
    "a food without a value",
    { ...KEFIR, carbs: "", fat: " " },
    FOOD,
    "nutrition_incomplete",
    ["carbs", "fat"],
  ],
  [
    "a supplement with some of its values",
    { ...KEFIR, carbs: "" },
    COUNTED,
    "nutrition_all_or_none",
    ["energy_kcal", "carbs", "protein", "fiber", "fat"],
  ],
  [
    "fibre alone",
    { ...EMPTY, fiber: "3" },
    COUNTED,
    "nutrition_all_or_none",
    ["energy_kcal", "carbs", "protein", "fiber", "fat"],
  ],
  [
    "kJ instead of kcal",
    { ...KEFIR, energy_kcal: "1050" },
    WEIGHED,
    "energy_too_high",
    ["energy_kcal"],
  ],
  [
    "more grams than 100 g can hold",
    { ...KEFIR, protein: "100,1", fiber: "101" },
    FOOD,
    "nutrient_out_of_range",
    ["protein", "fiber"],
  ],
  [
    "something that is not a number",
    { ...KEFIR, carbs: "-1", fat: "un peu" },
    COUNTED,
    "invalid_nutrition",
    ["carbs", "fat"],
  ],
])("refuses %s", (_, fields, rule, message, wrong) => {
  expect(nutritionProblem(fields, rule)).toEqual({
    message: `errors.${message}`,
    fields: wrong,
  })
})

test("kJ are noticed before the other fields are filled", () => {
  const fields = { ...EMPTY, energy_kcal: "1050" }

  expect(energyProblem(fields, true)?.message).toBe("errors.energy_too_high")
  expect(energyProblem(fields, false)).toBeUndefined()
  expect(energyProblem(EMPTY, true)).toBeUndefined()
})

test("tells if two nutritions are the same", () => {
  const kefir = nutritionOf(KEFIR)

  expect(areSameValues(kefir, nutritionOf(KEFIR))).toBe(true)
  expect(areSameValues(null, null)).toBe(true)
  expect(areSameValues(kefir, null)).toBe(false)
  expect(areSameValues(kefir, nutritionOf({ ...KEFIR, fiber: "0" }))).toBe(
    false
  )
})
