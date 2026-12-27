import { hourIn } from "./dates"

/** How many days before the end of a supplement the e-mail leaves. The member can type another. */
export const THRESHOLDS = [30, 60, 80]

const MIN_DAYS = 8
const MAX_DAYS = 365

/** When the API sends the e-mails, in Paris. */
const SENDING_HOUR = 8

/** The threshold that was typed. Gives nothing for what the API would refuse. */
export function parseThreshold(text: string): number | undefined {
  const days = /^\d+$/.test(text.trim()) ? Number(text) : NaN
  return days >= MIN_DAYS && days <= MAX_DAYS ? days : undefined
}

/** When the next e-mails leave. */
export function nextMorning(now: Date) {
  return hourIn("Europe/Paris", now) < SENDING_HOUR
    ? "settings.thisMorning"
    : "settings.tomorrowMorning"
}
