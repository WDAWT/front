import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { shortNames } from "./foods"

type Meal = components["schemas"]["MealResponse"]

/** Under the name of a meal: what is in it, in a few words. */
export function mealText(
  { foods, supplements }: Pick<Meal, "foods" | "supplements">,
  { t, language }: I18n
): string {
  if (foods.length > 0) {
    return shortNames(
      foods.map(({ food }) => food),
      language
    )
  }
  return t(supplements.length > 0 ? "meal.onlySupplements" : "meal.empty")
}

/** In grams: a milliliter counts as one. */
export function foodWeight({ foods }: Pick<Meal, "foods">): number {
  return foods.reduce((total, { quantity }) => total + quantity, 0)
}

/** Those that hold this supplement. */
export function mealsWithSupplement(meals: Meal[], id: string): Meal[] {
  return meals.filter(({ supplements }) =>
    supplements.some(({ supplement }) => supplement.id === id)
  )
}

/** Those that hold this food. */
export function mealsWithFood(meals: Meal[], id: string): Meal[] {
  return meals.filter(({ foods }) => foods.some(({ food }) => food.id === id))
}
