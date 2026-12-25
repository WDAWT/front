// A time is the one of the API, such as "08:00". It belongs to no date and to no time zone.

const HOURS = 24

/** « 08:00 », or "8:00 AM" in English. */
export function timeText(time: string, language: string): string {
  if (language === "fr") return time
  return withPlainSpaces(
    new Date(`1970-01-01T${time}Z`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
    })
  )
}

/** « 6 h », or "6 AM" in English. */
export function hourText(hour: number, language: string): string {
  return withPlainSpaces(
    language === "fr"
      ? hour.toLocaleString("fr-FR", { style: "unit", unit: "hour" })
      : new Date(Date.UTC(1970, 0, 1, hour)).toLocaleTimeString("en-US", {
          hour: "numeric",
          timeZone: "UTC",
        })
  )
}

/** The time on the clock of this browser. */
export function clockOf(moment: Date): string {
  const [hours, minutes] = [moment.getHours(), moment.getMinutes()]
  return `${twoDigits(hours)}:${twoDigits(minutes)}`
}

/** How many of them start in each hour of the day, from midnight. */
export function countByHour(times: string[]): number[] {
  const counts = Array.from({ length: HOURS }, () => 0)
  for (const time of times) counts[hourOf(time)]++
  return counts
}

export const hourOf = (time: string) => Number(time.slice(0, 2))

/** The one of the API for a whole hour. */
export const startOfHour = (hour: number) => `${twoDigits(hour)}:00`

const twoDigits = (value: number) => String(value).padStart(2, "0")

/** Browsers put a narrow space there, and not all of them the same one. */
const withPlainSpaces = (text: string) => text.replace(/\s/g, "\u00a0")
