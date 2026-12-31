import type { components } from "@/api/schema"

import { addDays, shortWeekday } from "./dates"
import { localeOf } from "./numbers"

export type Weekday = components["schemas"]["Weekday"]

/** In the order of the week, which is also the one of the capsules. */
export const WEEKDAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const satisfies readonly Weekday[]

/** Any Monday: only the names of its week matter. */
const A_MONDAY = "2024-01-01"
const dayFor = (weekday: Weekday) =>
  addDays(A_MONDAY, WEEKDAYS.indexOf(weekday))

/** « lundi », « lun. » or « L ». */
export function weekdayName(
  weekday: Weekday,
  language: string,
  length: "long" | "short" | "narrow"
): string {
  return new Date(dayFor(weekday)).toLocaleDateString(localeOf(language), {
    weekday: length,
    timeZone: "UTC",
  })
}

/** « Lun », on a button. */
export function weekdayLabel(weekday: Weekday, language: string): string {
  return shortWeekday(dayFor(weekday), language)
}

/** Whatever the order in which they were chosen. */
export function inWeekOrder(weekdays: readonly Weekday[]): Weekday[] {
  return WEEKDAYS.filter((weekday) => weekdays.includes(weekday))
}
