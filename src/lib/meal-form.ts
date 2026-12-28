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

export type FoodLine = {
  food: Food
  /** In the unit of the food or, when it is counted, a number of pieces. */
  quantity: string
  /** What the form wrote there by itself: something else was typed. */
  given: string
  isCounted: boolean
  /** What one piece weighs. Only counts with the pieces. */
  pieceWeight: string
  /** In its other unit, before it changed. */
  former?: FoodLine
}
export type SupplementLine = { supplement: Supplement; quantity: string }

/** What the form holds. The amounts are written as people do. */
export type MealFields = {
  name: string
  description: string
  foods: FoodLine[]
  supplements: SupplementLine[]
}

/** In grams or in milliliters. */
const FIRST_QUANTITY = "100"

/** A food that was just chosen. */
export function foodLineOf(food: Food, language: string): FoodLine {
  return {
    food,
    quantity: FIRST_QUANTITY,
    given: FIRST_QUANTITY,
    isCounted: false,
    pieceWeight: pieceWeightField(food, language),
  }
}

const pieceWeightField = ({ piece_weight }: Food, language: string) =>
  piece_weight === null ? "" : numberField(piece_weight, language)

/** The fields of a meal, or those of a new one. */
export function mealFieldsOf(
  meal: Meal | undefined,
  language: string
): MealFields {
  return {
    name: meal?.name ?? "",
    description: meal?.description ?? "",
    foods: (meal?.foods ?? []).map(({ food, quantity, pieces }) => {
      const text = numberField(pieces ?? quantity, language)
      return {
        food,
        quantity: text,
        given: text,
        isCounted: pieces !== null,
        pieceWeight:
          pieces === null
            ? pieceWeightField(food, language)
            : numberField(rounded(quantity / pieces), language),
      }
    }),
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
    foods: fields.foods.map((line) => ({
      food_id: line.food.id,
      quantity: foodAmount(line)!,
      pieces: line.isCounted ? parseAmount(line.quantity)! : null,
    })),
    supplements: fields.supplements.map(({ supplement, quantity }) => ({
      supplement_id: supplement.id,
      quantity: parseAmount(quantity)!,
    })),
  }
}

/**
 * How much there is in all, in the unit of the food: 3 eggs of 50 g are 150 g. Nothing for what
 * cannot be read yet.
 */
export function foodAmount(
  line: Pick<FoodLine, "quantity" | "isCounted" | "pieceWeight">
): number | undefined {
  const amount = parseAmount(line.quantity)
  if (!line.isCounted || amount === undefined) return amount
  const weight = parseAmount(line.pieceWeight)
  if (weight === undefined) return undefined
  // The API keeps three decimals, and refuses what is too small or too large for them.
  return parseAmount(`${rounded(amount * weight)}`)
}

/** To the three decimals of the API. */
const rounded = (value: number) => Math.round(value * 1000) / 1000

/**
 * The same line, counted or weighed. Without typing anything in between, going back finds what was
 * there. A number that was just typed is already the one of the pieces: « 3 », then « pièces ». Any
 * other one is converted.
 */
export function withUnit(
  { former, ...line }: FoodLine,
  isCounted: boolean,
  language: string
): FoodLine {
  if (isCounted === line.isCounted) return { ...line, former }
  const amount = foodAmount(line)
  const isTyped = line.quantity !== line.given
  const isSame = !isTyped && line.pieceWeight === former?.pieceWeight
  if (former && (isSame || (!isCounted && amount === undefined))) return former

  const quantity = converted()
  return { ...line, isCounted, quantity, given: quantity, former: line }

  function converted() {
    if (!isCounted) {
      return amount === undefined
        ? FIRST_QUANTITY
        : numberField(amount, language)
    }
    if (amount !== undefined && isTyped) return line.quantity
    const weight = parseAmount(line.pieceWeight)
    const pieces = weight && amount ? Math.round(amount / weight) : 1
    return numberField(Math.max(pieces, 1), language)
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
  const amounts = [
    ...foods.map(foodAmount),
    ...supplements.map(({ quantity }) => parseAmount(quantity)),
  ]
  if (amounts.length === 0) return "errors.empty_meal"
  if (amounts.includes(undefined)) return "errors.invalid_amount"
}

/** Nothing for an amount that cannot be read yet. */
export function foodLineValues(line: FoodLine): Nutrition | undefined {
  const amount = foodAmount(line)
  if (amount !== undefined) return foodValues(line.food.nutrition, amount)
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
