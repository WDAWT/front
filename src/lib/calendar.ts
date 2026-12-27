import type { i18n as I18n } from "i18next"

import type { MyCalendar } from "@/api/restock-emails"

import { dayInText } from "./dates"

/** What the settings say about the calendar of the member. */
export function calendarHint(
  calendar: MyCalendar,
  today: string,
  { t, language }: I18n
): string {
  if (calendar.status === "connected") {
    if (!calendar.event) return t("calendar.noReminder")
    const { day } = calendar.event
    // It stays where it was until something is bought.
    return t(day < today ? "calendar.lastReminder" : "calendar.nextReminder", {
      day: dayInText(day, language, today),
    })
  }
  return calendar.file_day
    ? t("calendar.fileOnly", {
        day: dayInText(calendar.file_day, language, today),
      })
    : t("calendar.settingsText")
}
