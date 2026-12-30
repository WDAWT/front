import type { HealthAnswers, HealthPeriods } from "@/api/health"

import type { ErrorKey } from "./errors"
import type { EntryTime, ScoreName } from "./health"
import { numberField, parseNumber } from "./numbers"
import { lowerFirst } from "./text"

/** What the fields hold. An empty text, or `null`, is no answer. */
export type HealthFields = Record<ScoreName, number | null> & {
  /** In kilos, written as people do. */
  weight: string
  hours: string
  minutes: string
  has_soreness: boolean | null
  soreness_areas: string
  notes: string
}

/** The words that help to say where it is sore. */
export const AREAS = [
  "legs",
  "back",
  "arms",
  "shoulders",
  "glutes",
  "abs",
] as const

export const MOST_AREAS = 500
export const MOST_NOTES = 2000

/** The fields of an entry, or those of a new one. */
export function healthFieldsOf(
  entry: HealthAnswers | undefined,
  language: string
): HealthFields {
  const minutes = entry?.sleep_minutes ?? null
  const weight = entry?.weight_kg ?? null
  return {
    weight: weight === null ? "" : numberField(weight, language),
    hours: minutes === null ? "" : `${Math.floor(minutes / 60)}`,
    minutes: minutes === null ? "" : `${minutes % 60}`.padStart(2, "0"),
    sleep_quality: entry?.sleep_quality ?? null,
    digestion_quality: entry?.digestion_quality ?? null,
    stress_level: entry?.stress_level ?? null,
    pain_level: entry?.pain_level ?? null,
    fatigue_level: entry?.fatigue_level ?? null,
    has_soreness: entry?.has_soreness ?? null,
    soreness_areas: entry?.soreness_areas ?? "",
    notes: entry?.notes ?? "",
  }
}

/** What the API receives. */
export function answersOf(fields: HealthFields): HealthAnswers {
  const { hours, minutes, has_soreness, soreness_areas, notes } = fields
  const hasTime = hours !== "" || minutes !== ""
  return {
    weight_kg: parseNumber(fields.weight) ?? null,
    sleep_minutes: hasTime ? Number(hours) * 60 + Number(minutes) : null,
    sleep_quality: fields.sleep_quality,
    digestion_quality: fields.digestion_quality,
    stress_level: fields.stress_level,
    pain_level: fields.pain_level,
    fatigue_level: fields.fatigue_level,
    has_soreness,
    soreness_areas: (has_soreness && soreness_areas.trim()) || null,
    notes: notes.trim() || null,
  }
}

/** Only what is not the same any more. */
export function changesOf(
  entry: HealthAnswers,
  answers: HealthAnswers
): Partial<HealthAnswers> {
  const names = Object.keys(answers) as (keyof HealthAnswers)[]
  return Object.fromEntries(
    names
      .filter((name) => answers[name] !== entry[name])
      .map((name) => [name, answers[name]])
  )
}

const MOST_WEIGHT = 500

/** The rule of the API (src/domain/model/health_entry.py), to answer without waiting for it. */
export function weightError(text: string): ErrorKey | undefined {
  if (!text.trim()) return undefined
  const weight = parseNumber(text) ?? 0
  const isValid = weight > 0 && weight <= MOST_WEIGHT
  return isValid ? undefined : "errors.invalid_body_weight"
}

const DAY = 24 * 60

/** The two fields hold figures, and nothing else. */
export function sleepError(
  fields: Pick<HealthFields, "hours" | "minutes">
): ErrorKey | undefined {
  const minutes = Number(fields.minutes)
  const isTooLong = Number(fields.hours) * 60 + minutes > DAY || minutes > 59
  return isTooLong ? "errors.sleep_too_long" : undefined
}

/** No answer is required, but one is needed. A wrong weight is one: it has its own message. */
export function hasAnswer(fields: HealthFields): boolean {
  if (fields.weight.trim()) return true
  return Object.values(answersOf(fields)).some((answer) => answer !== null)
}

/** What was typed, one area after the other. */
const areasOf = (text: string) =>
  text
    .split(",")
    .map((area) => area.trim())
    .filter(Boolean)

const isSame = (area: string, other: string) =>
  area.localeCompare(other, undefined, { sensitivity: "accent" }) === 0

export function hasArea(text: string, area: string): boolean {
  return areasOf(text).some((each) => isSame(each, area))
}

/** Adds an area at the end, or removes it. The others stay as they were typed. */
export function toggleArea(text: string, area: string): string {
  const areas = areasOf(text)
  if (hasArea(text, area)) {
    return areas.filter((each) => !isSame(each, area)).join(", ")
  }
  const longer = [...areas, areas.length === 0 ? area : lowerFirst(area)].join(
    ", "
  )
  return longer.length > MOST_AREAS ? text : longer
}

/** What an empty form starts with: now or, when it is filled in, the last one that is not. */
export function firstPeriod({ items }: HealthPeriods) {
  return items.find(({ entry }) => !entry) ?? items[0]
}

/** An older entry, or one of the other frequency, still changes. It just has no choice of day. */
export function canChoose(
  { period, items }: HealthPeriods,
  { period: chosen, starts_on }: EntryTime
): boolean {
  return period === chosen && items.some((item) => item.starts_on === starts_on)
}

/** Which night the hours of sleep are about. */
export function nightKey(
  { period, starts_on }: EntryTime,
  { items }: HealthPeriods
) {
  if (period === "week") return "health.averageNight"
  return starts_on === items[0].starts_on
    ? "health.lastNight"
    : "health.nightBefore"
}
