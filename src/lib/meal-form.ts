import type { components } from "@/api/schema"

import type { ErrorKey } from "./errors"
import { numberField } from "./numbers"
import {
  foodValues,
  supplementValues,
  totalOf,
  type Nutrition,
  type Totals,
} from "./nutrition"
import { parseAmount } from "./supplement-form"

type Meal = components["schemas"]["MealResponse"]
type NewMeal = components["schemas"]["CreateMealRequest"]
type Food = components["schemas"]["FoodResponse"]
type Supplement = components["schemas"]["SupplementOfMeal"]

export type FoodLine = { food: Food; quantity: string }
export type SupplementLine = { supplement: Supplement; quantity: string }

/** What the form holds. The amounts are written as people do. */
export type MealFields = {
  name: string
  description: string
  foods: FoodLine[]
  supplements: SupplementLine[]
}

/** In grams or in milliliters. */
export const FIRST_QUANTITY = "100"

/** The fields of a meal, or those of a new one. */
export function mealFieldsOf(
  meal: Meal | undefined,
  language: string
): MealFields {
  return {
    name: meal?.name ?? "",
    description: meal?.description ?? "",
    foods: (meal?.foods ?? []).map(({ food, quantity }) => ({
      food,
      quantity: numberField(quantity, language),
    })),
    supplements: (meal?.supplements ?? []).map(({ supplement, quantity }) => ({
      supplement,
      quantity: numberField(quantity, language),
    })),
  }
}

/** What the API receives. The fields are valid. */
export function mealOf(fields: MealFields): NewMeal {
  return {
    name: fields.name.trim(),
    description: fields.description.trim() || null,
    foods: fields.foods.map(({ food, quantity }) => ({
      food_id: food.id,
      quantity: parseAmount(quantity)!,
    })),
    supplements: fields.supplements.map(({ supplement, quantity }) => ({
      supplement_id: supplement.id,
      quantity: parseAmount(quantity)!,
    })),
  }
}

/** The lines of my foods that are not in the list any more. Nobody deletes the others. */
export function deletedFoods(
  lines: FoodLine[],
  mine: Pick<Food, "id">[] | undefined
): number[] {
  return indexesOf(
    lines,
    ({ food }) => food.owner_id !== null && isGone(food, mine)
  )
}

export function deletedSupplements(
  lines: SupplementLine[],
  mine: Pick<Supplement, "id">[] | undefined
): number[] {
  return indexesOf(lines, ({ supplement }) => isGone(supplement, mine))
}

/** Unknown while the list has not come. */
function isGone({ id }: { id: string }, mine: { id: string }[] | undefined) {
  return mine !== undefined && !mine.some((item) => item.id === id)
}

function indexesOf<Item>(items: Item[], isKept: (item: Item) => boolean) {
  return items.flatMap((item, index) => (isKept(item) ? [index] : []))
}

/** The rules of the API (src/domain/model/meal.py) about what a meal holds. */
export function mealProblem({
  foods,
  supplements,
}: Pick<MealFields, "foods" | "supplements">): ErrorKey | undefined {
  const lines = [...foods, ...supplements]
  if (lines.length === 0) return "errors.empty_meal"
  if (lines.some(({ quantity }) => parseAmount(quantity) === undefined)) {
    return "errors.invalid_amount"
  }
}

/** Nothing for an amount that cannot be read yet. */
export function foodLineValues({
  food,
  quantity,
}: FoodLine): Nutrition | undefined {
  const amount = parseAmount(quantity)
  if (amount !== undefined) return foodValues(food.nutrition, amount)
}

/** Nothing either for a supplement without a nutrition. */
export function supplementLineValues({
  supplement: { nutrition, dose_unit: unit },
  quantity,
}: SupplementLine): Nutrition | undefined {
  const amount = parseAmount(quantity)
  if (amount !== undefined && nutrition) {
    return supplementValues(nutrition, unit, amount)
  }
}

/** Follows what is typed. */
export function mealTotals({
  foods,
  supplements,
}: Pick<MealFields, "foods" | "supplements">): Totals {
  return totalOf(
    [
      ...foods.map(foodLineValues),
      ...supplements.map(supplementLineValues),
    ].filter((values) => values !== undefined)
  )
}
