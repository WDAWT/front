import type { components } from "@/api/schema"

import { lowerFirst } from "./text"

type FoodName = Pick<components["schemas"]["FoodResponse"], "name" | "name_en">

/** The catalogue has both languages. What a member wrote is never translated. */
export function foodName(
  { name, name_en }: FoodName,
  language: string
): string {
  return language === "en" ? (name_en ?? name) : name
}

/** « Riz blanc, poulet, haricot vert »: what comes before the first comma or parenthesis. */
export function shortNames(foods: FoodName[], language: string): string {
  return foods
    .map((food) => {
      const name = foodName(food, language)
      return name.split(/[,(]/)[0].trim() || name
    })
    .map((name, index) => (index === 0 ? name : lowerFirst(name)))
    .join(", ")
}
