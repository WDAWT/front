import type { i18n as I18n } from "i18next"

import type { Notification } from "@/api/notifications"

import { dayOf, daysBetween, shortDate } from "./dates"

/** « aujourd'hui », « hier », « il y a 3 j », then « 2 nov. » after 13 days. For a diet day too. */
export function ageOf(
  createdAt: string,
  today: string,
  { t, language }: I18n
): string {
  const day = dayOf(new Date(createdAt))
  const days = daysBetween(day, today)
  if (days <= 0) return t("time.today")
  if (days === 1) return t("time.yesterday")
  if (days <= 13) return t("time.daysAgo", { count: days })
  return shortDate(day, language, today)
}

type Texts = {
  title: string
  description: string
  /** The language of the texts, when it is not the one of the page. */
  lang?: string
}

/**
 * The API writes in French. In another language, a reminder is written again from the name of its
 * supplement.
 */
export function textsOf(
  { title, description }: Pick<Notification, "title" | "description">,
  supplementName: string | undefined,
  { t, language }: I18n
): Texts {
  if (language === "fr") return { title, description }
  if (supplementName === undefined) return { title, description, lang: "fr" }
  return {
    title: t("notifications.reminderTitle", { name: supplementName }),
    description: t("notifications.reminderText"),
  }
}

/** The number on the bell. */
export function badgeOf(unread: number): string | undefined {
  if (unread === 0) return undefined
  return unread > 9 ? "9+" : String(unread)
}
