import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { timeText } from "./times"

type DietDay = components["schemas"]["DietDayResponse"]
type DayMeal = DietDay["meals"][number]
type SupplementOfMeal = components["schemas"]["SupplementOfMeal"]

export type DayKind = DietDay["kind"]

/** « 5 repas, de 08:00 à 22:30 ». The API gives the meals in the order of their times. */
export function daySummary(meals: DayMeal[], { t, language }: I18n): string {
  const [first, last] = [meals[0], meals.at(-1)]
  if (!first || !last) return t("day.summary", { count: 0 })
  return t("day.summary", {
    count: meals.length,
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
export function nextMeal<Meal extends { time: string }>(
  meals: Meal[],
  clock: string
): Meal | undefined {
  return meals.find(({ time }) => time >= clock)
}

/** Those that hold this meal. */
export function daysWithMeal(days: DietDay[], id: string): DietDay[] {
  return days.filter(({ meals }) => meals.some(({ meal }) => meal.id === id))
}

/** One of the meals of a day, when it is still there. */
export function mealOfDay(
  day: DietDay | undefined,
  id: string | null
): DayMeal["meal"] | undefined {
  return day?.meals.find(({ meal }) => meal.id === id)?.meal
}
