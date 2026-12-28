import type { TFunction } from "i18next"

import { localeOf } from "./numbers"

/** For the name of a meal, a workout, a day, a food or a supplement. */
const LONGEST_NAME = 100

export function upperFirst(text: string): string {
  const [first = "", ...others] = text
  return first.toLocaleUpperCase() + others.join("")
}

/** « TFL » and « B12 » keep their capital. */
export function lowerFirst(text: string): string {
  if (/^.[\p{Lu}\d]/u.test(text)) return text
  const [first = "", ...others] = text
  return first.toLocaleLowerCase() + others.join("")
}

/** « Riz blanc, poulet, haricot vert »: what comes before the first comma or parenthesis of each name. */
export function shortList(names: string[]): string {
  return names
    .map((name) => name.split(/[,(]/)[0].trim() || name)
    .map((name, index) => (index === 0 ? name : lowerFirst(name)))
    .join(", ")
}

/** « Journée ON, Journée OFF et Dimanche en famille » */
export function listText(names: string[], language: string): string {
  return new Intl.ListFormat(localeOf(language)).format(names)
}

/** « Poulet et riz (copie) ». A long name is cut: the copy must fit too. */
export function copyName(
  name: string,
  t: TFunction,
  text: "meal.copyName" | "chart.copyName" = "meal.copyName"
): string {
  const room = LONGEST_NAME - t(text, { name: "" }).length
  const letters = [...name]
  const start =
    letters.length > room ? letters.slice(0, room).join("").trimEnd() : name
  return t(text, { name: start })
}
