// The API gives days, such as "2026-12-24", without a time: nothing here depends on the time zone
// of the browser.

import { localeOf } from "./numbers"
import { upperFirst } from "./text"

const DAY = 24 * 60 * 60 * 1000

/** The day of the API, which counts the stock in Paris. */
export const today = () => dayOf(new Date())

/** The day in Paris at this moment. */
export function dayOf(moment: Date): string {
  // Sweden writes its dates like the API.
  return moment.toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" })
}

export function daysBetween(start: string, end: string): number {
  return (Date.parse(end) - Date.parse(start)) / DAY
}

/** « 18 janv. », with the year when it is more than 11 months away, before or after. */
export function shortDate(day: string, language: string, now: string): string {
  const [year, month, date] = now.split("-").map(Number)
  // Date.UTC puts a thirteenth month in the next year, and a month below zero in the last one.
  const isFar =
    Date.parse(day) > Date.UTC(year, month - 1 + 11, date) ||
    Date.parse(day) < Date.UTC(year, month - 1 - 11, date)
  return new Date(day).toLocaleDateString(localeOf(language), {
    day: "numeric",
    month: "short",
    year: isFar ? "numeric" : undefined,
    timeZone: "UTC",
  })
}

/** « 18 janvier 2027 ». With `now`, the current year goes without saying. */
export function longDate(day: string, language: string, now?: string): string {
  return new Date(day).toLocaleDateString(localeOf(language), {
    day: "numeric",
    month: "long",
    year: day.slice(0, 4) === now?.slice(0, 4) ? undefined : "numeric",
    timeZone: "UTC",
  })
}

/** « Jeudi 24 décembre », where the browser is: the clock beside it is its own. */
export function dayTitle(moment: Date, language: string): string {
  const text = moment.toLocaleDateString(localeOf(language), {
    weekday: "long",
    day: "numeric",
    month: "long",
  })
  return upperFirst(text)
}
