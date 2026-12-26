import type { components } from "@/api/schema"

import { shortList } from "./text"

type FoodName = Pick<components["schemas"]["FoodResponse"], "name" | "name_en">

/** The catalogue has both languages. What a member wrote is never translated. */
export function foodName(
  { name, name_en }: FoodName,
  language: string
): string {
  return language === "en" ? (name_en ?? name) : name
}

/** « Riz blanc, poulet, haricot vert » */
export function shortNames(foods: FoodName[], language: string): string {
  return shortList(foods.map((food) => foodName(food, language)))
}
