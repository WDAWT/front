import type { TFunction } from "i18next"

import { localeOf } from "./numbers"

/** For the name of a meal, a day, a food or a supplement. */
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

/** « Journée ON, Journée OFF et Dimanche en famille » */
export function listText(names: string[], language: string): string {
  return new Intl.ListFormat(localeOf(language)).format(names)
}

/** « Poulet et riz (copie) ». A long name is cut: the copy must fit too. */
export function copyName(name: string, t: TFunction): string {
  const room = LONGEST_NAME - t("meal.copyName", { name: "" }).length
  const letters = [...name]
  const start =
    letters.length > room ? letters.slice(0, room).join("").trimEnd() : name
  return t("meal.copyName", { name: start })
}
