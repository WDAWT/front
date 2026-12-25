import { localeOf } from "./numbers"

export function upperFirst(text: string): string {
  const [first = "", ...others] = text
  return first.toLocaleUpperCase() + others.join("")
}

export function lowerFirst(text: string): string {
  const [first = "", ...others] = text
  return first.toLocaleLowerCase() + others.join("")
}

/** « Journée ON, Journée OFF et Dimanche en famille » */
export function listText(names: string[], language: string): string {
  return new Intl.ListFormat(localeOf(language)).format(names)
}
