import type { i18n, TFunction } from "i18next"

import type { HealthEntry, HealthPeriods } from "@/api/health"

import { dayName, weekEnds } from "./dates"
import { weightText } from "./task"
import { lowerFirst } from "./text"

/** Out of ten. High is good for the first two, and hard for the others. */
export const SCORES = [
  { name: "sleep_quality", tone: "good" },
  { name: "digestion_quality", tone: "good" },
  { name: "stress_level", tone: "hard" },
  { name: "pain_level", tone: "hard" },
  { name: "fatigue_level", tone: "hard" },
] as const

export type ScoreName = (typeof SCORES)[number]["name"]
export type ScoreTone = (typeof SCORES)[number]["tone"]

/** What takes the focus once an entry is closed. */
export const ADD_ENTRY_ID = "add-health-entry"
export const SETTINGS_LINK_ID = "health-settings-link"
export const entryCardId = (id: string) => `health-entry-${id}`

/** When an entry is about. */
export type EntryTime = Pick<HealthEntry, "period" | "starts_on">

/** « Mercredi 23 décembre » or « Semaine du 7 au 13 décembre ». */
export function entryName(
  { period, starts_on }: EntryTime,
  { t, language }: i18n,
  today: string
): string {
  return period === "day"
    ? dayName(starts_on, language, today)
    : t("health.weekOf", weekEnds(starts_on, language, today))
}

/** « Supprimer la fiche du mercredi 23 décembre ? » In English, a day keeps its capital. */
export function deleteTitle(
  entry: EntryTime,
  i18n: i18n,
  today: string
): string {
  const { t, language } = i18n
  const name = entryName(entry, i18n, today)
  return entry.period === "week"
    ? t("health.deleteWeekTitle", { week: lowerFirst(name) })
    : t("health.deleteDayTitle", {
        day: language === "fr" ? lowerFirst(name) : name,
      })
}

/** « 7 h 20 », « 7 h 05 », « 7 h » or « 45 min ». */
export function timeSlept(sleepMinutes: number, t: TFunction): string {
  const hours = Math.floor(sleepMinutes / 60)
  const minutes = sleepMinutes % 60
  if (hours === 0) return t("health.minutes", { minutes })
  if (minutes === 0) return t("health.hours", { hours })
  return t("health.hoursMinutes", {
    hours,
    minutes: `${minutes}`.padStart(2, "0"),
  })
}

/** « 7 h 20 de sommeil », or « … par nuit » for a week. */
export function sleepText(
  { period, sleep_minutes }: Pick<HealthEntry, "period" | "sleep_minutes">,
  t: TFunction
): string {
  if (sleep_minutes === null) return t("health.sleepUnknown")
  return t(period === "week" ? "health.sleptANight" : "health.slept", {
    time: timeSlept(sleep_minutes, t),
  })
}

/** « 7 h 20 de sommeil, 64,2 kg ». Without a weight, nothing says that it is missing. */
export function summaryText(
  entry: Pick<HealthEntry, "period" | "sleep_minutes" | "weight_kg">,
  i18n: i18n
): string {
  const sleep = sleepText(entry, i18n.t)
  if (entry.weight_kg === null) return sleep
  const weight = weightText(entry.weight_kg, i18n)
  return i18n.t("health.withWeight", { sleep, weight })
}

type Soreness = Pick<HealthEntry, "has_soreness" | "soreness_areas">

/** Where it is sore, as it was typed. */
export function sorenessText(
  { has_soreness, soreness_areas }: Soreness,
  t: TFunction
): string {
  if (has_soreness === null) return t("health.noAnswer")
  if (!has_soreness) return t("health.noSoreness")
  return soreness_areas ?? t("health.yes")
}

/** « Courbatures : jambes, bas du dos ». Nothing when nothing is sore. */
export function sorenessLine(
  { has_soreness, soreness_areas }: Soreness,
  { t, language }: i18n
): string | undefined {
  if (!has_soreness) return undefined
  if (!soreness_areas) {
    return t("health.sorenessIn", { areas: lowerFirst(t("health.yes")) })
  }
  return t("health.sorenessIn", {
    areas: language === "fr" ? lowerFirst(soreness_areas) : soreness_areas,
  })
}

/** What the first card of your entries offers. Nothing once there is nothing left to fill in. */
export function toFillKey({ period, items }: HealthPeriods, total: number) {
  if (items.every(({ entry }) => entry)) return undefined
  if (total === 0) return "health.fillFirst"
  if (!items[0].entry) {
    return period === "day" ? "health.fillToday" : "health.fillThisWeek"
  }
  return period === "day" ? "health.catchUpDay" : "health.catchUpWeek"
}

/** How often you fill in an entry, and who reads them. */
export function ruleKey(frequency: "daily" | "weekly", isShared: boolean) {
  if (frequency === "daily") {
    return isShared ? "health.dailyShared" : "health.dailyPrivate"
  }
  return isShared ? "health.weeklyShared" : "health.weeklyPrivate"
}
