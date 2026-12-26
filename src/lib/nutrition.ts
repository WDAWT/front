import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { amountOf } from "./dose"
import { formatNumber } from "./numbers"

type DoseUnit = components["schemas"]["DoseUnit"]

export type Nutrition = components["schemas"]["NutritionResponse"]
export type Totals = components["schemas"]["TotalsResponse"]

/** Always shown in this order. */
export const NUTRIENTS = ["carbs", "protein", "fiber", "fat"] as const
export type Nutrient = (typeof NUTRIENTS)[number]

/** What brings the calories. Those of fibre are not counted apart. */
const ENERGY_PARTS = ["carbs", "protein", "fat"] as const
type EnergyPart = (typeof ENERGY_PARTS)[number]

const KCAL_PER_GRAM: Record<EnergyPart, number> = {
  carbs: 4,
  protein: 4,
  fat: 9,
}

/** A food is described for 100 g or for 100 ml. */
export function foodValues(nutrition: Nutrition, quantity: number): Nutrition {
  return times(nutrition, quantity / 100)
}

/** So is a supplement counted in one of them. The others are described for one unit. */
export function supplementValues(
  nutrition: Nutrition,
  unit: DoseUnit,
  quantity: number
): Nutrition {
  return isWeighed(unit)
    ? foodValues(nutrition, quantity)
    : times(nutrition, quantity)
}

export function isWeighed(unit: DoseUnit): unit is "gram" | "milliliter" {
  return unit === "gram" || unit === "milliliter"
}

function times(values: Nutrition, factor: number): Nutrition {
  return {
    energy_kcal: values.energy_kcal * factor,
    carbs: values.carbs * factor,
    protein: values.protein * factor,
    fiber: values.fiber === null ? null : values.fiber * factor,
    fat: values.fat * factor,
  }
}

/** Only for a form: the API gives the other totals. */
export function totalOf(values: (Nutrition | Totals)[]): Totals {
  const sum = (key: keyof Nutrition) =>
    values.reduce((total, value) => total + (value[key] ?? 0), 0)
  return {
    energy_kcal: sum("energy_kcal"),
    carbs: sum("carbs"),
    protein: sum("protein"),
    fiber: sum("fiber"),
    fat: sum("fat"),
    // It counts for nothing, and the total says so.
    has_unknown_fiber: values.some(
      (value) =>
        value.fiber === null ||
        ("has_unknown_fiber" in value && value.has_unknown_fiber)
    ),
  }
}

/** The calories that each part brings, without those that bring none. */
export function energyParts(
  values: Pick<Totals, EnergyPart>
): { part: EnergyPart; kcal: number }[] {
  return ENERGY_PARTS.map((part) => ({
    part,
    kcal: values[part] * KCAL_PER_GRAM[part],
  })).filter(({ kcal }) => kcal > 0)
}

/** Without calories, there is nothing to say: no energy, no capsule and no figure. */
export function hasEnergy({ energy_kcal }: Pick<Totals, "energy_kcal">) {
  return energy_kcal > 0
}

// Values are rounded here, once, and never before.

/** « kcal », beside a field. */
export function energyUnit({ t }: I18n): string {
  return t("nutrition.kcal", { value: "" }).trim()
}

/** « 2 067 kcal » */
export function energyText(value: number, i18n: I18n): string {
  return i18n.t("nutrition.kcal", { value: energyFigure(value, i18n) })
}

/** The same, or nothing without calories. */
export function energyIfAny(
  totals: Pick<Totals, "energy_kcal">,
  i18n: I18n
): string | undefined {
  return hasEnergy(totals) ? energyText(totals.energy_kcal, i18n) : undefined
}

/** « 113 kcal, 24 g de protéines, 1,5 g de glucides, 1,2 g de lipides par dose » */
export function nutritionText(
  nutrition: Nutrition,
  unit: DoseUnit,
  i18n: I18n
): string {
  return i18n.t("supplement.nutritionText", {
    energy: energyText(nutrition.energy_kcal, i18n),
    protein: gramsText(nutrition.protein, i18n),
    carbs: gramsText(nutrition.carbs, i18n),
    fat: gramsText(nutrition.fat, i18n),
    per: i18n.t(`per.${unit}`),
  })
}

/** What the values of a food or of a supplement are for: « 100 g » or « 1 dose ». */
export function valuesAmount(unit: DoseUnit, i18n: I18n): string {
  return amountOf(isWeighed(unit) ? 100 : 1, unit, i18n)
}

/** « 310 », in a table. */
export function energyFigure(value: number, { language }: I18n): string {
  return formatNumber(round(value, 0), language)
}

/** « 77 g » or « 4,7 g », in a total: no decimal from 10 up, and one below. */
export function gramsText(value: number, i18n: I18n): string {
  return grams(value, value < 10 ? 1 : 0, i18n)
}

/** « 66,4 g » or « 7 g », in a table. */
export function gramsFigure(value: number | null, i18n: I18n): string {
  return value === null ? i18n.t("nutrition.unknown") : grams(value, 1, i18n)
}

/** Fibre that some foods do not give: « ≥ 17 g ». */
export function atLeast(text: string, isAtLeast: boolean, { t }: I18n): string {
  return isAtLeast ? t("nutrition.atLeast", { value: text }) : text
}

function grams(value: number, digits: number, { t, language }: I18n): string {
  return t("nutrition.grams", {
    value: formatNumber(round(value, digits), language),
  })
}

/** Computers write 0.35 a little under it: the nudge gives it its half back. */
function round(value: number, digits: number): number {
  const factor = 10 ** digits
  return Math.round(value * factor + 1e-7) / factor
}
