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

/** The hour of the clocks of this place, from 0 to 23. */
export function hourIn(timeZone: string, moment: Date): number {
  return Number(
    moment.toLocaleTimeString("en-US", {
      hour: "numeric",
      hourCycle: "h23",
      timeZone,
    })
  )
}

export function daysBetween(start: string, end: string): number {
  return (Date.parse(end) - Date.parse(start)) / DAY
}

export function addDays(day: string, count: number): string {
  return new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10)
}

/** « 18 janv. », with the year when it is more than 11 months away, before or after. */
export function shortDate(day: string, language: string, now: string): string {
  return write(new Date(day), language, {
    month: "short",
    year: isFar(day, now) ? "numeric" : undefined,
    timeZone: "UTC",
  })
}

/** « 24 déc. », under a chart: its period already says the year. */
export function chartDay(day: string, language: string): string {
  return write(new Date(day), language, { month: "short", timeZone: "UTC" })
}

/** « déc. », or « déc. 26 » when there are more than twelve of them. */
export function chartMonth(
  day: string,
  language: string,
  hasYear = false
): string {
  return new Date(day).toLocaleDateString(localeOf(language), {
    month: "short",
    year: hasYear ? "2-digit" : undefined,
    timeZone: "UTC",
  })
}

/** « mar. 22 déc. ». With `now`, its year follows the same rule as the one of a short date. */
export function nearDay(day: string, language: string, now?: string): string {
  return write(new Date(day), language, {
    weekday: "short",
    month: "short",
    year: now && isFar(day, now) ? "numeric" : undefined,
    timeZone: "UTC",
  })
}

/** « Décembre 2026 » */
export function monthName(day: string, language: string): string {
  return upperFirst(
    new Date(day).toLocaleDateString(localeOf(language), {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    })
  )
}

/** « vendredi 25 décembre », inside a sentence. Its year follows the same rule. */
export function dayInText(day: string, language: string, now: string): string {
  return inOnePiece(
    write(new Date(day), language, {
      weekday: "long",
      month: "long",
      year: isFar(day, now) ? "numeric" : undefined,
      timeZone: "UTC",
    })
  )
}

/** The three lines of a page of a calendar: « déc. », « 25 » and « ven. ». */
export function calendarPage(day: string, language: string) {
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Date(day).toLocaleDateString(localeOf(language), {
      timeZone: "UTC",
      ...options,
    })
  return {
    month: part({ month: "short" }),
    date: part({ day: "numeric" }),
    weekday: part({ weekday: "short" }),
  }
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
  const sunday = addDays(monday, 6)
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

/** More than 11 months away, before or after: without its year, nobody would know which one it is. */
function isFar(day: string, now: string): boolean {
  const [year, month, date] = now.split("-").map(Number)
  // Date.UTC puts a thirteenth month in the next year, and a month below zero in the last one.
  return (
    Date.parse(day) > Date.UTC(year, month - 1 + 11, date) ||
    Date.parse(day) < Date.UTC(year, month - 1 - 11, date)
  )
}

const isSameYear = (day: string, now: string) =>
  day.slice(0, 4) === now.slice(0, 4)

/** A line never ends between a day and its month. It can after a comma. */
export const inOnePiece = (date: string) => date.replace(/(?<!,) /g, "\u00a0")
