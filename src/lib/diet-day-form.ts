import type { components } from "@/api/schema"

import type { DayKind } from "./diet-day"
import type { ErrorKey } from "./errors"
import { totalOf, type Totals } from "./nutrition"
import { hourOf, startOfHour } from "./times"

type DietDay = components["schemas"]["DietDayResponse"]
type NewDietDay = components["schemas"]["CreateDietDayRequest"]
type Meal = components["schemas"]["MealResponse"]

/** The time is the one of the API, or nothing while it is not complete. */
export type MealLine = { time: string; mealId: string }

/** What the form holds. The meals keep the order in which they were added. */
export type DietDayFields = {
  kind: DayKind
  name: string
  description: string
  meals: MealLine[]
}

const FIRST_HOUR = 8
const HOURS_BETWEEN = 4
const LAST_HOUR = 23

/** The fields of a day, or those of a new one. */
export function dietDayFieldsOf(day: DietDay | undefined): DietDayFields {
  return {
    kind: day?.kind ?? "diet",
    name: day?.name ?? "",
    description: day?.description ?? "",
    meals: (day?.meals ?? []).map(({ time, meal }) => ({
      time,
      mealId: meal.id,
    })),
  }
}

/** What the API receives. The fields are valid. */
export function dietDayOf(fields: DietDayFields): NewDietDay {
  return {
    kind: fields.kind,
    name: fields.name.trim(),
    description: fields.description.trim() || null,
    meals: fields.meals.map(({ time, mealId }) => ({ time, meal_id: mealId })),
  }
}

/** The lines of the meals that are not in the list any more. */
export function deletedMeals(
  lines: MealLine[],
  meals: Pick<Meal, "id">[]
): number[] {
  return lines.flatMap(({ mealId }, index) =>
    meals.some(({ id }) => id === mealId) ? [] : [index]
  )
}

/** What « Ajouter un repas » proposes: later than the last one, and not there yet if possible. */
export function nextLine(
  lines: MealLine[],
  meals: Pick<Meal, "id">[]
): MealLine {
  const last = lines.findLast(({ time }) => time)
  const hour = last
    ? Math.min(hourOf(last.time) + HOURS_BETWEEN, LAST_HOUR)
    : FIRST_HOUR
  const isNew = ({ id }: Pick<Meal, "id">) =>
    !lines.some(({ mealId }) => mealId === id)
  return {
    time: startOfHour(hour),
    mealId: (meals.find(isNew) ?? meals[0]).id,
  }
}

/** The same meal at the same time, one more time. */
export function isRepeated(lines: MealLine[], index: number): boolean {
  const { time, mealId } = lines[index]
  return (
    time !== "" &&
    lines
      .slice(0, index)
      .some((other) => other.time === time && other.mealId === mealId)
  )
}

/** The rules of the API (src/domain/model/diet_day.py) about the meals of a day. */
export function dietDayProblem(lines: MealLine[]): ErrorKey | undefined {
  if (lines.length === 0) return "errors.empty_day"
  if (lines.some(({ time }) => !time)) return "errors.time_missing"
  return repeatedProblem(lines)
}

/** The only one to say while the day is being written. */
export function repeatedProblem(lines: MealLine[]): ErrorKey | undefined {
  if (lines.some((_, index) => isRepeated(lines, index))) {
    return "errors.repeated_meal"
  }
}

/** Follows what is typed. */
export function dietDayTotals(lines: MealLine[], meals: Meal[]): Totals {
  return totalOf(
    lines
      .map(({ mealId }) => meals.find(({ id }) => id === mealId)?.totals)
      .filter((totals) => totals !== undefined)
  )
}
