import { afterAll, beforeAll, expect, test } from "vitest"

import demo from "../../design/demo.json"
import type { components } from "@/api/schema"

import {
  deletedMeals,
  dietDayFieldsOf,
  dietDayOf,
  dietDayTotals,
  isComplete,
  isRepeated,
  leavingText,
  mealsProblem,
  nextLine,
  repeatedProblem,
  workoutLineProblem,
} from "./diet-day-form"
import i18n from "./i18n"

let before: string
beforeAll(() => void (before = i18n.language))
afterAll(() => i18n.changeLanguage(before))

const ME = demo.me.id
const DAYS = demo.dietDays[
  ME as keyof typeof demo.dietDays
] as components["schemas"]["DietDayResponse"][]
const MEALS = demo.meals[
  ME as keyof typeof demo.meals
] as components["schemas"]["MealResponse"][]
const [ON_DAY, OFF_DAY] = DAYS
const TRAINING_DAY = DAYS.find(({ kind }) => kind === "training")!
const NO_WORKOUT = { time: "18:00", workoutId: "" }

const [first, second] = MEALS
const line = (time: string, { id } = first) => ({ time, mealId: id })

test("a day goes to the form and back to the API", () => {
  expect(dietDayFieldsOf(undefined)).toEqual({
    kind: "diet",
    name: "",
    description: "",
    meals: [],
    workout: NO_WORKOUT,
  })
  expect(dietDayFieldsOf(undefined, "training").kind).toBe("training")
  // The one of the day comes first.
  expect(dietDayFieldsOf(OFF_DAY, "training").kind).toBe("diet")

  for (const day of [ON_DAY, OFF_DAY, TRAINING_DAY]) {
    const { kind, name, description, meals, workout } = day
    expect(dietDayOf(dietDayFieldsOf(day))).toEqual({
      kind,
      name,
      description,
      meals: meals.map(({ time, meal }) => ({ time, meal_id: meal.id })),
      workout: workout && {
        time: workout.time,
        workout_id: workout.workout!.id,
      },
    })
  }
  expect(
    dietDayOf({
      ...dietDayFieldsOf(undefined),
      name: " Repos ",
      description: " ",
    })
  ).toMatchObject({ name: "Repos", description: null })
})

test("only what the kind holds is sent", () => {
  const fields = dietDayFieldsOf(ON_DAY)
  expect(dietDayOf({ ...fields, kind: "diet" }).workout).toBeNull()
  expect(dietDayOf({ ...fields, kind: "diet" }).meals).toHaveLength(5)
  expect(dietDayOf({ ...fields, kind: "training" }).meals).toEqual([])
  expect(dietDayOf({ ...fields, kind: "training" }).workout).toEqual({
    time: "18:00",
    workout_id: ON_DAY.workout!.workout!.id,
  })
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
  expect(mealsProblem(good)).toBeUndefined()

  const wrong = [...good, line("20:00")]
  expect(repeatedProblem(wrong)).toBe("errors.repeated_meal")
  expect(mealsProblem(wrong)).toBe("errors.repeated_meal")
  expect(wrong.map((_, index) => isRepeated(wrong, index))).toEqual([
    false,
    false,
    false,
    true,
  ])
})

test("a day needs a meal, and a meal needs a time", () => {
  expect(mealsProblem([])).toBe("errors.empty_day")
  expect(mealsProblem([line("08:00"), line("")])).toBe("errors.time_missing")
  // It is only said when the form is sent.
  expect(repeatedProblem([])).toBeUndefined()
  expect(repeatedProblem([line(""), line("")])).toBeUndefined()
})

test("the lines of the meals deleted elsewhere are found", () => {
  const lines = [line("08:00"), line("12:00", second), line("16:00")]
  expect(deletedMeals(lines, MEALS)).toEqual([])
  expect(deletedMeals(lines, [second])).toEqual([0, 2])
})

test("a workout has to be chosen, then to have a time", () => {
  expect(workoutLineProblem(NO_WORKOUT)).toBe("errors.missing_workout")
  expect(workoutLineProblem({ time: "", workoutId: "" })).toBe(
    "errors.missing_workout"
  )
  expect(workoutLineProblem({ time: "", workoutId: "push" })).toBe(
    "errors.workout_time_missing"
  )
  expect(
    workoutLineProblem({ time: "18:00", workoutId: "push" })
  ).toBeUndefined()
})

test("a day whose workout was deleted keeps its time, and asks for another one", () => {
  const fields = dietDayFieldsOf({
    ...ON_DAY,
    workout: { time: "19:15", workout: null },
  })
  expect(fields.workout).toEqual({ time: "19:15", workoutId: "" })
  expect(isComplete(fields)).toBe(false)
})

test("only what the kind holds has to be complete", () => {
  const nothing = dietDayFieldsOf(undefined)
  const meals = [line("08:00")]
  const workout = { time: "18:00", workoutId: "push" }
  for (const [kind, fields] of [
    ["diet", { meals }],
    ["training", { workout }],
    ["diet_and_training", { meals, workout }],
  ] as const) {
    expect(isComplete({ ...nothing, kind })).toBe(false)
    expect(isComplete({ ...nothing, kind, ...fields })).toBe(true)
  }
  const both = { ...nothing, kind: "diet_and_training" } as const
  expect(isComplete({ ...both, meals })).toBe(false)
  expect(isComplete({ ...both, workout })).toBe(false)
})

test.each([
  [
    "fr",
    "les 5 repas",
    "la séance Push",
    "En enregistrant, tu retires {what} de cette journée.",
  ],
  [
    "en",
    "the 5 meals",
    "the workout Push",
    "When you save, {what} will leave this day.",
  ],
])("in %s, says what leaves a day", async (language, meals, workout, start) => {
  await i18n.changeLanguage(language)
  const said = (what: string) =>
    expect.stringContaining(start.replace("{what}", what))
  expect(leavingText(ON_DAY, "training", i18n)).toEqual(said(meals))
  expect(leavingText(ON_DAY, "diet", i18n)).toEqual(said(workout))
  expect(leavingText(ON_DAY, "diet_and_training", i18n)).toBeUndefined()
  // Its workout is already gone.
  const day = { ...ON_DAY, workout: { time: "18:00", workout: null } }
  expect(leavingText(day, "diet", i18n)).toBeUndefined()
})
