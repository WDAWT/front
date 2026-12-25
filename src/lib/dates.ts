// The API gives days, such as "2026-12-24", without a time: nothing here depends on the time zone
// of the browser.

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

const localeOf = (language: string) => (language === "fr" ? "fr-FR" : "en-US")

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
