import type { i18n as I18n } from "i18next"

import type { SharedCalendar } from "@/api/calendar"
import type { MyCalendar } from "@/api/restock-emails"

import { dayInText, daysBetween } from "./dates"
import { clockOf, timeText } from "./times"

/** The calendars that the site knows how to open. */
export type CalendarName = "apple" | "outlook" | "outlookWork"

/** What opens each calendar to subscribe to the address, which is the secret of a member. */
export function calendarLinks(apiUrl: string, token: string, title: string) {
  const calendar = `${apiUrl}/calendars/${encodeURIComponent(token)}`
  const address = `${calendar}.ics`
  // Outlook refuses `webcal:` there.
  const parameters = Object.entries({ url: address, name: title })
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join("&")
  const outlookOf = (host: string) =>
    `https://${host}/calendar/0/addfromweb?${parameters}`
  return {
    address,
    /** Only the event of the day, without any update. */
    file: `${calendar}/event.ics`,
    // The devices of Apple offer to subscribe to these addresses, whatever the browser.
    apple: address.replace(/^https?:/, "webcal:"),
    outlook: outlookOf("outlook.live.com"),
    outlookWork: outlookOf("outlook.office.com"),
  }
}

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

/** The day that an old event still shows. It has to be deleted by hand, until this day is past. */
export function wrongDay(
  { status, file_day, event }: SharedCalendar,
  today: string
): string | undefined {
  if (status !== "file_outdated" || !file_day) return undefined
  return event || file_day >= today ? file_day : undefined
}

/** « aujourd'hui à 08:12 », « hier à 23:50 », then « il y a 3 j ». */
export function whenRead(
  read_at: string,
  now: Date,
  { t, language }: I18n
): string {
  const moment = new Date(read_at)
  // On the clocks of this browser, as the time.
  const [day, today] = [moment, now].map((one) =>
    one.toLocaleDateString("sv-SE")
  )
  const days = daysBetween(day, today)
  if (days > 1) return t("time.daysAgo", { count: days })
  return t("calendar.dayAt", {
    day: t(days < 1 ? "time.today" : "time.yesterday"),
    time: timeText(clockOf(moment), language),
  })
}
