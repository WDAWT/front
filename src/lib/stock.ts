import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { daysBetween, shortDate } from "./dates"
import { amountOf } from "./dose"

type Stock = Pick<
  components["schemas"]["MySupplement"],
  "estimated_stock" | "runs_out_on" | "dose_unit"
>

export type StockLevel = "none" | "out" | "low" | "ok"

const LOW_DAYS = 7

/** How long the stock lasts. The API computes the day, and there is none before a purchase. */
export function stockLevel(
  { runs_out_on: day }: Pick<Stock, "runs_out_on">,
  today: string
): StockLevel {
  if (day === null) return "none"
  const days = daysBetween(today, day)
  if (days <= 0) return "out"
  return days <= LOW_DAYS ? "low" : "ok"
}

/** Those that are out of stock, or soon will be: the most urgent first. */
export function toBuyAgain<Item extends Pick<Stock, "runs_out_on">>(
  supplements: Item[],
  today: string
): (Item & { runs_out_on: string })[] {
  return supplements
    .filter(
      (supplement): supplement is Item & { runs_out_on: string } =>
        supplement.runs_out_on !== null &&
        stockLevel(supplement, today) !== "ok"
    )
    .sort((one, other) => one.runs_out_on.localeCompare(other.runs_out_on))
}

/** « 50 gélules ». An estimate has no decimal from 10 up, and one below. */
export function stockAmount(stock: Stock, i18n: I18n): string {
  const left = stock.estimated_stock ?? 0
  return amountOf(
    Number(left.toFixed(left < 10 ? 1 : 0)),
    stock.dose_unit,
    i18n
  )
}

/** « Fin le 18 janv. », « Fin dans 5 jours » or « Épuisé », on a card. */
export function stockEnd(
  stock: Stock & { runs_out_on: string },
  today: string,
  { t, language }: I18n
): string {
  const day = stock.runs_out_on
  switch (stockLevel(stock, today)) {
    case "out":
      return t("stock.out")
    case "low":
      return t("stock.endsIn", { count: daysBetween(today, day) })
    default:
      return t("stock.ends", { date: shortDate(day, language, today) })
  }
}

/** « dans 5 jours », « épuisé aujourd'hui » or « épuisé depuis 3 jours », in the sheet. */
export function stockCountdown(day: string, today: string, { t }: I18n) {
  const days = daysBetween(today, day)
  if (days > 0) return t("stock.inDays", { count: days })
  return days === 0 ? t("stock.outToday") : t("stock.outFor", { count: -days })
}
