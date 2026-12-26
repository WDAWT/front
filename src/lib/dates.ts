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
  return write(new Date(day), language, {
    month: "short",
    year: isFar ? "numeric" : undefined,
    timeZone: "UTC",
  })
}

/** « 18 janvier 2027 ». With `now`, the current year goes without saying. */
export function longDate(day: string, language: string, now?: string): string {
  return write(new Date(day), language, {
    month: "long",
    year: now && isSameYear(day, now) ? undefined : "numeric",
    timeZone: "UTC",
  })
}

/** « Mercredi 23 décembre », with the year when it is not the one of `now`. */
export function dayName(day: string, language: string, now: string): string {
  return upperFirst(
    inOnePiece(
      write(new Date(day), language, {
        weekday: "long",
        month: "long",
        year: isSameYear(day, now) ? undefined : "numeric",
        timeZone: "UTC",
      })
    )
  )
}

/** « Mer », or “Wed” in English. */
export function shortWeekday(day: string, language: string): string {
  const text = new Date(day).toLocaleDateString(localeOf(language), {
    weekday: "short",
    timeZone: "UTC",
  })
  return upperFirst(text.replace(".", ""))
}

/**
 * The two ends of the week that starts on this Monday: « 7 » and « 13 décembre », or “December 7”
 * and “13”. The month is written once when it is the same, and the year when it is not the one of
 * `now`.
 */
export function weekEnds(
  monday: string,
  language: string,
  now: string,
  month: "long" | "short" = "long"
): { from: string; to: string } {
  const sunday = new Date(Date.parse(monday) + 6 * DAY)
    .toISOString()
    .slice(0, 10)
  const isSameMonth = monday.slice(0, 7) === sunday.slice(0, 7)
  const isFrench = language === "fr"
  const year = isSameYear(monday, now) ? undefined : "numeric"
  const end = (day: string, options: Intl.DateTimeFormatOptions) =>
    inOnePiece(write(new Date(day), language, { timeZone: "UTC", ...options }))

  return {
    from: end(monday, { month: isSameMonth && isFrench ? undefined : month }),
    to:
      isSameMonth && !isFrench
        ? // “December 7 to 13, 2025”
          [end(sunday, {}), year && sunday.slice(0, 4)]
            .filter(Boolean)
            .join(", ")
        : end(sunday, { month, year }),
  }
}

/** « Jeudi 24 décembre », where the browser is: the clock beside it is its own. */
export function dayTitle(moment: Date, language: string): string {
  return upperFirst(write(moment, language, { weekday: "long", month: "long" }))
}

/** A date with its day. In French, the first one of a month is « 1er ». */
function write(
  moment: Date,
  language: string,
  options: Intl.DateTimeFormatOptions
): string {
  const text = moment.toLocaleDateString(localeOf(language), {
    day: "numeric",
    ...options,
  })
  return language === "fr" ? text.replace(/(?<!\d)1(?!\d)/, "1er") : text
}

const isSameYear = (day: string, now: string) =>
  day.slice(0, 4) === now.slice(0, 4)

/** A line never ends between a day and its month. It can after a comma. */
const inOnePiece = (date: string) => date.replace(/(?<!,) /g, "\u00a0")
