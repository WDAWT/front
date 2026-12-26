import { afterAll, beforeAll, expect, test } from "vitest"

import demo from "../../design/demo.json" with { type: "json" }
import {
  daySummary,
  daysWithMeal,
  daysWithWorkout,
  mealOfDay,
  nextSlot,
  slotsOf,
  supplementsOf,
} from "./diet-day"
import i18n, { type Language } from "./i18n"

const days = demo.dietDays[
  "b77d1e92-1b9b-4ce3-bc0e-5c133f634d5d"
] as Parameters<typeof daysWithMeal>[0]
const [ON] = days
const { meals, workout } = ON
const OFF = days.find(({ kind }) => kind === "diet")!
const TRAINING = days.find(({ kind }) => kind === "training")!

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

  const day = { meals: meals.slice(0, count), workout: null }
  expect(daySummary(day, i18n)).toBe(text)
})

test.each<[Language, number, string]>([
  ["fr", 5, "5 repas et 1 séance, de 08:00 à 22:30"],
  ["fr", 0, "1 séance, à 18:00"],
  ["en", 5, "5 meals and 1 workout, 8:00\u00a0AM to 10:30\u00a0PM"],
  ["en", 0, "1 workout, at 6:00\u00a0PM"],
])(
  "in %s, a day of %i meals and a workout is « %s »",
  async (language, count, text) => {
    await i18n.changeLanguage(language)

    const day = { meals: meals.slice(0, count), workout }
    expect(daySummary(day, i18n)).toBe(text)
    // Its time stays when it is deleted.
    const gone = { ...day, workout: { ...workout!, workout: null } }
    expect(daySummary(gone, i18n)).toBe(text)
  }
)

test("a day where everything is at the same time has only one", async () => {
  await i18n.changeLanguage("fr")
  const [{ time }] = meals
  const day = {
    meals: [meals[0], { ...meals[1], time }],
    workout: { ...workout!, time },
  }
  expect(daySummary(day, i18n)).toBe("2 repas et 1 séance, à 08:00")
})

test("the workout comes at its time, after the meal of the same time", () => {
  const timesOf = (time: string) =>
    slotsOf({ meals, workout: { ...workout!, time } }).map((slot) =>
      slot.meal ? slot.time : `${slot.time} workout`
    )

  expect(timesOf("18:00")).toEqual([
    "08:00",
    "12:00",
    "16:00",
    "18:00 workout",
    "20:00",
    "22:30",
  ])
  expect(timesOf("08:00").slice(0, 2)).toEqual(["08:00", "08:00 workout"])
  expect(timesOf("06:15")[0]).toBe("06:15 workout")
  expect(slotsOf(OFF)).toEqual(OFF.meals)
  expect(slotsOf(TRAINING)).toEqual([TRAINING.workout])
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
])("at %s, the next one is at %s", (clock, time) => {
  expect(nextSlot(meals, clock)?.time).toBe(time)
})

test("finds the days that hold a meal", () => {
  const { meal } = meals[0]
  const names = days
    .filter((day) => day.meals.some((slot) => slot.meal.name === meal.name))
    .map(({ name }) => name)

  expect(daysWithMeal(days, meal.id).map(({ name }) => name)).toEqual(names)
  expect(daysWithMeal(days, "unknown")).toEqual([])
})

test("finds the days that hold a workout", () => {
  const { id } = workout!.workout!

  expect(daysWithWorkout(days, id)).toEqual([ON])
  expect(daysWithWorkout(days, "unknown")).toEqual([])
  expect(daysWithWorkout(days)).toEqual([])
})

test("opens a meal only from a day that still holds it", () => {
  const { meal } = meals[1]

  expect(mealOfDay(ON, meal.id)).toBe(meal)
  expect(mealOfDay(ON, "unknown")).toBeUndefined()
  expect(mealOfDay(ON, null)).toBeUndefined()
  expect(mealOfDay(undefined, meal.id)).toBeUndefined()
})
