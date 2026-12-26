import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { listText } from "./text"
import { timeText } from "./times"

type DietDay = components["schemas"]["DietDayResponse"]
type DayMeal = DietDay["meals"][number]
type Workout = components["schemas"]["WorkoutResponse"]
type SupplementOfMeal = components["schemas"]["SupplementOfMeal"]

export type DayKind = DietDay["kind"]

/** In the order of the form. */
export const DAY_KINDS = [
  "diet",
  "diet_and_training",
  "training",
] as const satisfies readonly DayKind[]

export const holdsMeals = (kind: DayKind) => kind !== "training"
export const holdsWorkout = (kind: DayKind) => kind !== "diet"

/** One line of a day. A workout that was deleted is `null`, and keeps its time. */
export type DaySlot =
  | { time: string; meal: DayMeal["meal"]; workout?: undefined }
  | { time: string; meal?: undefined; workout: Workout | null }

/** The meals and the workout, in the order of their times. */
export function slotsOf({
  meals,
  workout,
}: Pick<DietDay, "meals" | "workout">): DaySlot[] {
  const slots: DaySlot[] = workout ? [...meals, workout] : [...meals]
  return slots.sort((one, other) => one.time.localeCompare(other.time))
}

/** « 5 repas et 1 séance, de 08:00 à 22:30 » */
export function daySummary(
  day: Pick<DietDay, "meals" | "workout">,
  { t, language }: I18n
): string {
  const slots = slotsOf(day)
  const [first, last] = [slots.at(0), slots.at(-1)]
  if (!first || !last) return t("day.noMeals")
  const { length } = day.meals
  const what = listText(
    [
      ...(length > 0 ? [t("members.meals", { count: length })] : []),
      ...(day.workout ? [t("day.oneWorkout")] : []),
    ],
    language
  )
  if (first.time === last.time) {
    return t("day.at", { what, time: timeText(first.time, language) })
  }
  return t("day.between", {
    what,
    from: timeText(first.time, language),
    to: timeText(last.time, language),
  })
}

/** Each one once, in the order in which the day takes them. */
export function supplementsOf(meals: DayMeal[]): SupplementOfMeal[] {
  const all = meals.flatMap(({ meal }) =>
    meal.supplements.map(({ supplement }) => supplement)
  )
  return [
    ...new Map(all.map((supplement) => [supplement.id, supplement])).values(),
  ]
}

/** The first one from now on, or nothing after the last one. */
export function nextSlot<Slot extends { time: string }>(
  slots: Slot[],
  clock: string
): Slot | undefined {
  return slots.find(({ time }) => time >= clock)
}

/** Those that hold this meal. */
export function daysWithMeal(days: DietDay[], id: string): DietDay[] {
  return days.filter(({ meals }) => meals.some(({ meal }) => meal.id === id))
}

/** Those that hold this workout. */
export function daysWithWorkout(days: DietDay[], id?: string): DietDay[] {
  return id ? days.filter(({ workout }) => workout?.workout?.id === id) : []
}

/** One of the meals of a day, when it is still there. */
export function mealOfDay(
  day: DietDay | undefined,
  id: string | null
): DayMeal["meal"] | undefined {
  return day?.meals.find(({ meal }) => meal.id === id)?.meal
}

/** Its workout, when it is still the one of the address. */
export function workoutOfDay(
  day: DietDay | undefined,
  id: string | null
): Workout | undefined {
  const workout = day?.workout?.workout
  return workout && workout.id === id ? workout : undefined
}
