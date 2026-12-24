import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { formatNumber } from "./numbers"

type Dose = Pick<
  components["schemas"]["SupplementResponse"],
  "dose_amount" | "dose_unit" | "intakes_per_day" | "days_per_week"
>

const EVERY_DAY = 7

/** « 2 gélules » */
export function doseAmount(dose: Dose, { t, language }: I18n): string {
  return t(`dose.${dose.dose_unit}`, {
    count: dose.dose_amount,
    value: formatNumber(dose.dose_amount, language),
  })
}

/** « 2 fois par jour, 5 jours par semaine », in the sheet and in the form. */
export function doseFrequency(dose: Dose, { t }: I18n): string {
  return t("dose.both", {
    times: timesADay(dose, t),
    days:
      dose.days_per_week === EVERY_DAY
        ? t("dose.everyDay")
        : t("dose.daysAWeek", { count: dose.days_per_week }),
  })
}

/** « 2 fois par jour, 5 j/7 », on a card. What goes without saying is left out. */
export function shortDoseFrequency(dose: Dose, { t }: I18n): string {
  const count = dose.days_per_week
  if (count === EVERY_DAY) return timesADay(dose, t)
  if (dose.intakes_per_day === 1) return t("dose.daysAWeek", { count })
  return t("dose.both", {
    times: timesADay(dose, t),
    days: t("dose.daysAWeekShort", { count }),
  })
}

function timesADay(dose: Dose, t: I18n["t"]): string {
  return dose.intakes_per_day === 2
    ? t("dose.twiceADay")
    : t("dose.timesADay", { count: dose.intakes_per_day })
}
