import type { ErrorKey } from "./errors"
import { formatNumber, parseNumber } from "./numbers"
import { NUTRIENTS, type Nutrition } from "./nutrition"

/** What the five fields hold, as people write it. */
export type NutritionFields = Record<keyof Nutrition, string>

export const NUTRITION_FIELDS = ["energy_kcal", ...NUTRIENTS] as const

/** Pure fat, the richest food, has 900 kcal for 100 g. */
const MOST_ENERGY = 900
const MOST_GRAMS = 100

export function nutritionFieldsOf(
  nutrition: Nutrition | null | undefined,
  language: string
): NutritionFields {
  const textOf = (value: number | null | undefined) =>
    value == null ? "" : formatNumber(value, language, { useGrouping: false })
  return {
    energy_kcal: textOf(nutrition?.energy_kcal),
    carbs: textOf(nutrition?.carbs),
    protein: textOf(nutrition?.protein),
    fiber: textOf(nutrition?.fiber),
    fat: textOf(nutrition?.fat),
  }
}

/** What the API receives. The fields are valid: they are all empty when there is nothing. */
export function nutritionOf(fields: NutritionFields): Nutrition | null {
  const [energy_kcal, carbs, protein, fat] = [
    parseNumber(fields.energy_kcal),
    parseNumber(fields.carbs),
    parseNumber(fields.protein),
    parseNumber(fields.fat),
  ]
  if (
    energy_kcal === undefined ||
    carbs === undefined ||
    protein === undefined ||
    fat === undefined
  ) {
    return null
  }
  return {
    energy_kcal,
    carbs,
    protein,
    fiber: parseNumber(fields.fiber) ?? null,
    fat,
  }
}

export function areSameValues(
  one: Nutrition | null,
  other: Nutrition | null
): boolean {
  return NUTRITION_FIELDS.every((field) => one?.[field] === other?.[field])
}

export type NutritionProblem = {
  message: ErrorKey
  fields: readonly (keyof Nutrition)[]
}

type NutritionRule = {
  /** For 100 g or 100 ml, which cannot hold more. */
  isFor100: boolean
  /** A food needs its values, a supplement can go without. */
  isRequired: boolean
}

/** The rules of the API (src/domain/model/nutrition.py): the first one that is broken, and where. */
export function nutritionProblem(
  fields: NutritionFields,
  { isFor100, isRequired }: NutritionRule
): NutritionProblem | undefined {
  const energy = energyProblem(fields, isFor100)
  if (energy) return energy

  const isEmpty = (field: keyof Nutrition) => !fields[field].trim()
  if (!isRequired && NUTRITION_FIELDS.every(isEmpty)) return undefined
  const missing = NUTRITION_FIELDS.filter(
    (field) => field !== "fiber" && isEmpty(field)
  )
  if (missing.length > 0) {
    return isRequired
      ? { message: "errors.nutrition_incomplete", fields: missing }
      : { message: "errors.nutrition_all_or_none", fields: NUTRITION_FIELDS }
  }

  const unreadable = NUTRITION_FIELDS.filter(
    (field) => !isEmpty(field) && parseNumber(fields[field]) === undefined
  )
  if (unreadable.length > 0) {
    return { message: "errors.invalid_nutrition", fields: unreadable }
  }
  const tooMuch = NUTRIENTS.filter(
    (field) => (parseNumber(fields[field]) ?? 0) > MOST_GRAMS
  )
  if (isFor100 && tooMuch.length > 0) {
    return { message: "errors.nutrient_out_of_range", fields: tooMuch }
  }
}

/** The label gave kJ: this one does not wait for the end of the form. */
export function energyProblem(
  fields: NutritionFields,
  isFor100: boolean
): NutritionProblem | undefined {
  if (isFor100 && (parseNumber(fields.energy_kcal) ?? 0) > MOST_ENERGY) {
    return { message: "errors.energy_too_high", fields: ["energy_kcal"] }
  }
}
