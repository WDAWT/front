import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { formatNumber } from "./numbers"

type Dose = Pick<
  components["schemas"]["SupplementResponse"],
  "dose_amount" | "dose_unit" | "intakes_per_day" | "days_per_week"
>

type Frequency = Pick<Dose, "intakes_per_day" | "days_per_week">

/** What an amount is counted in. A piece is only for a food: one egg. */
type Unit = Dose["dose_unit"] | "piece"

const EVERY_DAY = 7

/** « 2 gélules » */
export function doseAmount(dose: Dose, i18n: I18n): string {
  return amountOf(dose.dose_amount, dose.dose_unit, i18n)
}

export function amountOf(
  value: number,
  unit: Unit,
  { t, language }: I18n
): string {
  return t(`dose.${unit}`, {
    count: value,
    value: formatNumber(value, language),
  })
}

/** « gélules » or « g », beside a field. Several, as long as there is no number. */
export function unitOf(
  value: number | undefined,
  unit: Unit,
  { t }: I18n
): string {
  return t(`dose.${unit}`, { count: value ?? 2, value: "" }).trim()
}

/** « 2 fois par jour, 5 jours par semaine », in the sheet and in the form. */
export function doseFrequency(dose: Frequency, { t }: I18n): string {
  return t("dose.both", {
    times: timesADay(dose, t),
    days:
      dose.days_per_week === EVERY_DAY
        ? t("dose.everyDay")
        : t("dose.daysAWeek", { count: dose.days_per_week }),
  })
}

/** « 2 fois par jour, 5 j/7 », on a card. What goes without saying is left out. */
export function shortDoseFrequency(dose: Frequency, { t }: I18n): string {
  const count = dose.days_per_week
  if (count === EVERY_DAY) return timesADay(dose, t)
  if (dose.intakes_per_day === 1) return t("dose.daysAWeek", { count })
  return t("dose.both", {
    times: timesADay(dose, t),
    days: t("dose.daysAWeekShort", { count }),
  })
}

function timesADay(dose: Frequency, t: I18n["t"]): string {
  return dose.intakes_per_day === 2
    ? t("dose.twiceADay")
    : t("dose.timesADay", { count: dose.intakes_per_day })
}
