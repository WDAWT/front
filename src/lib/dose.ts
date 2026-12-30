import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { inOnePiece } from "./dates"
import { formatNumber } from "./numbers"
import { listText, upperFirst } from "./text"
import { WEEKDAYS, weekdayName, type Weekday } from "./weekdays"

type Dose = Pick<
  components["schemas"]["SupplementResponse"],
  "dose_amount" | "dose_unit" | "intakes_per_day" | "weekdays"
>

type Frequency = Pick<Dose, "intakes_per_day" | "weekdays">

/** What an amount is counted in. A piece is only for a food: one egg. */
type Unit = Dose["dose_unit"] | "piece"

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

/** « 2 fois par jour, du lundi au vendredi », in the sheet and in the form. */
export function doseFrequency(dose: Frequency, i18n: I18n): string {
  return i18n.t("dose.both", {
    times: timesADay(dose, i18n.t),
    days: daysInText(dose.weekdays, i18n, "long"),
  })
}

/** « 2 fois par jour, du lun. au ven. », on a card. What goes without saying is left out. */
export function shortDoseFrequency(dose: Frequency, i18n: I18n): string {
  const times = timesADay(dose, i18n.t)
  if (dose.weekdays.length === WEEKDAYS.length) return times
  const days = inOnePiece(daysInText(dose.weekdays, i18n, "short"))
  if (dose.intakes_per_day === 1) return upperFirst(days)
  return i18n.t("dose.both", { times, days })
}

/** At least one day, in the order of the week. */
function daysInText(
  weekdays: readonly Weekday[],
  { t, language }: I18n,
  length: "long" | "short"
): string {
  const name = (day: Weekday) => weekdayName(day, language, length)
  const isShort = length === "short"

  const others = WEEKDAYS.filter((day) => !weekdays.includes(day))
  if (others.length === 0) return t("dose.everyDay")
  if (others.length === 1) {
    return t(isShort ? "dose.everyDayButShort" : "dose.everyDayBut", {
      day: weekdayName(others[0], language, "long"),
    })
  }

  const count = weekdays.length
  const [first] = weekdays
  const last = weekdays[count - 1]
  const areInARow =
    WEEKDAYS.indexOf(last) - WEEKDAYS.indexOf(first) === count - 1
  if (count > 2 && areInARow) {
    return t("dose.fromDayToDay", { first: name(first), last: name(last) })
  }

  const names = weekdays.map(name)
  return isShort
    ? names.join(", ")
    : t("dose.onDays", { count, days: listText(names, language) })
}

function timesADay(dose: Frequency, t: I18n["t"]): string {
  return dose.intakes_per_day === 2
    ? t("dose.twiceADay")
    : t("dose.timesADay", { count: dose.intakes_per_day })
}
