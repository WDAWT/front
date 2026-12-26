import { expect, test } from "vitest"

import demo from "../../design/demo.json"
import type { components } from "@/api/schema"

import {
  deletedMeals,
  dietDayFieldsOf,
  dietDayOf,
  dietDayProblem,
  dietDayTotals,
  isRepeated,
  nextLine,
  repeatedProblem,
} from "./diet-day-form"

const ME = demo.me.id
const DAYS = demo.dietDays[
  ME as keyof typeof demo.dietDays
] as components["schemas"]["DietDayResponse"][]
const MEALS = demo.meals[
  ME as keyof typeof demo.meals
] as components["schemas"]["MealResponse"][]
const [TRAINING] = DAYS

const [first, second] = MEALS
const line = (time: string, { id } = first) => ({ time, mealId: id })

test("a day goes to the form and back to the API", () => {
  expect(dietDayFieldsOf(undefined)).toEqual({
    kind: "diet",
    name: "",
    description: "",
    meals: [],
  })
  expect(dietDayOf(dietDayFieldsOf(TRAINING))).toEqual({
    kind: "diet_and_training",
    name: TRAINING.name,
    description: TRAINING.description,
    meals: TRAINING.meals.map(({ time, meal }) => ({ time, meal_id: meal.id })),
  })
  expect(
    dietDayOf({ kind: "diet", name: " Repos ", description: " ", meals: [] })
  ).toMatchObject({ name: "Repos", description: null })
})

test("the total is the one of the API", () => {
  for (const day of DAYS) {
    const totals = dietDayTotals(dietDayFieldsOf(day).meals, MEALS)
    expect(totals.energy_kcal).toBeCloseTo(day.totals.energy_kcal, 2)
    expect(totals.fiber).toBeCloseTo(day.totals.fiber, 2)
    expect(totals.has_unknown_fiber).toBe(day.totals.has_unknown_fiber)
  }
})

test.each([
  ["nothing", [], "08:00"],
  ["a meal at 08:30", [line("08:30")], "12:00"],
  ["two meals, the last one earlier", [line("20:00"), line("09:00")], "13:00"],
  ["a meal at 21:00", [line("21:00")], "23:00"],
  ["a time that is being typed", [line("12:00"), line("")], "16:00"],
])("after %s, the next time is right", (_, lines, time) => {
  expect(nextLine(lines, MEALS).time).toBe(time)
})

test("the next meal is the first one that is not in the day", () => {
  expect(nextLine([], MEALS).mealId).toBe(first.id)
  expect(nextLine([line("08:00")], MEALS).mealId).toBe(second.id)
  expect(nextLine([line("08:00", second)], MEALS).mealId).toBe(first.id)
  // They are all there.
  const all = MEALS.map((meal) => line("08:00", meal))
  expect(nextLine(all, MEALS).mealId).toBe(first.id)
})

test("the same meal can come back, but not at the same time", () => {
  const good = [line("08:00"), line("08:00", second), line("20:00")]
  expect(repeatedProblem(good)).toBeUndefined()
  expect(dietDayProblem(good)).toBeUndefined()

  const wrong = [...good, line("20:00")]
  expect(repeatedProblem(wrong)).toBe("errors.repeated_meal")
  expect(dietDayProblem(wrong)).toBe("errors.repeated_meal")
  expect(wrong.map((_, index) => isRepeated(wrong, index))).toEqual([
    false,
    false,
    false,
    true,
  ])
})

test("a day needs a meal, and a meal needs a time", () => {
  expect(dietDayProblem([])).toBe("errors.empty_day")
  expect(dietDayProblem([line("08:00"), line("")])).toBe("errors.time_missing")
  // It is only said when the form is sent.
  expect(repeatedProblem([])).toBeUndefined()
  expect(repeatedProblem([line(""), line("")])).toBeUndefined()
})

test("the lines of the meals deleted elsewhere are found", () => {
  const lines = [line("08:00"), line("12:00", second), line("16:00")]
  expect(deletedMeals(lines, MEALS)).toEqual([])
  expect(deletedMeals(lines, [second])).toEqual([0, 2])
})
