import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { holdsMeals, holdsWorkout, type DayKind } from "./diet-day"
import type { ErrorKey } from "./errors"
import { totalOf, type Totals } from "./nutrition"
import { listText } from "./text"
import { hourOf, startOfHour } from "./times"

type DietDay = components["schemas"]["DietDayResponse"]
type NewDietDay = components["schemas"]["CreateDietDayRequest"]
type Meal = components["schemas"]["MealResponse"]

/** The time is the one of the API, or nothing while it is not complete. */
export type MealLine = { time: string; mealId: string }

/** Its id is empty until one is chosen, or when the one of the day was deleted. */
export type WorkoutLine = { time: string; workoutId: string }

/**
 * What the form holds. The meals keep the order in which they were added.
 *
 * The meals and the workout stay there when the kind has no place for them: only what it holds is
 * checked, counted and sent.
 */
export type DietDayFields = {
  kind: DayKind
  name: string
  description: string
  meals: MealLine[]
  workout: WorkoutLine
}

const FIRST_HOUR = 8
const HOURS_BETWEEN = 4
const LAST_HOUR = 23
const WORKOUT_TIME = "18:00"

/** The fields of a day, or those of a new one, which starts on this kind. */
export function dietDayFieldsOf(
  day: DietDay | undefined,
  kind: DayKind = "diet"
): DietDayFields {
  return {
    kind: day?.kind ?? kind,
    name: day?.name ?? "",
    description: day?.description ?? "",
    meals: (day?.meals ?? []).map(({ time, meal }) => ({
      time,
      mealId: meal.id,
    })),
    workout: {
      time: day?.workout?.time ?? WORKOUT_TIME,
      workoutId: day?.workout?.workout?.id ?? "",
    },
  }
}

/** What the API receives. The fields are valid. */
export function dietDayOf(fields: DietDayFields): NewDietDay {
  const { kind, workout } = fields
  return {
    kind,
    name: fields.name.trim(),
    description: fields.description.trim() || null,
    meals: holdsMeals(kind)
      ? fields.meals.map(({ time, mealId }) => ({ time, meal_id: mealId }))
      : [],
    workout: holdsWorkout(kind)
      ? { time: workout.time, workout_id: workout.workoutId }
      : null,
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
export function mealsProblem(lines: MealLine[]): ErrorKey | undefined {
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

/** Its rules about the workout. */
export function workoutLineProblem({
  time,
  workoutId,
}: WorkoutLine): ErrorKey | undefined {
  if (!workoutId) return "errors.missing_workout"
  if (!time) return "errors.workout_time_missing"
}

/** What the kind holds is complete. */
export function isComplete({ kind, meals, workout }: DietDayFields): boolean {
  return (
    (!holdsMeals(kind) || !mealsProblem(meals)) &&
    (!holdsWorkout(kind) || !workoutLineProblem(workout))
  )
}

/** What leaves a day that takes this kind, or nothing: « En enregistrant, tu retires les 5 repas… » */
export function leavingText(
  day: Pick<DietDay, "meals" | "workout">,
  kind: DayKind,
  { t, language }: I18n
): string | undefined {
  const { length } = day.meals
  const workout = day.workout?.workout
  const what = [
    ...(!holdsMeals(kind) && length > 0
      ? [t("day.theMeals", { count: length })]
      : []),
    ...(!holdsWorkout(kind) && workout
      ? [t("day.theWorkout", { name: workout.name })]
      : []),
  ]
  if (what.length > 0)
    return t("day.leaves", { what: listText(what, language) })
}
