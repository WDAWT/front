import type { components } from "@/api/schema"

import type { ErrorKey } from "./errors"
import { numberField, parseNumber } from "./numbers"
import {
  areSameValues,
  nutritionFieldsOf,
  nutritionOf,
  type NutritionFields,
} from "./nutrition-form"
import { WEEKDAYS, type Weekday } from "./weekdays"

type Supplement = components["schemas"]["SupplementResponse"]
type NewSupplement = components["schemas"]["CreateSupplementRequest"]
type Changes = components["schemas"]["EditSupplementRequest"]

/** What the fields hold. An empty text means nothing, and the dose is written as people do. */
export type SupplementFields = {
  name: string
  strength: string
  dose_amount: string
  dose_unit: components["schemas"]["DoseUnit"]
  intakes_per_day: number
  weekdays: Weekday[]
  nutrition: NutritionFields
  timing: string
  purchase_url: string
  affiliate_code: string
  description: string
}

export const DOSE_UNITS = [
  "capsule",
  "tablet",
  "gram",
  "milliliter",
  "scoop",
  "drop",
  "sachet",
] as const

/** The fields of a supplement, or those of a new one. */
export function fieldsOf(
  supplement: Supplement | undefined,
  language: string
): SupplementFields {
  return {
    name: supplement?.name ?? "",
    strength: supplement?.strength ?? "",
    dose_amount: numberField(supplement?.dose_amount ?? 1, language),
    dose_unit: supplement?.dose_unit ?? "capsule",
    intakes_per_day: supplement?.intakes_per_day ?? 1,
    weekdays: supplement?.weekdays ?? [...WEEKDAYS],
    nutrition: nutritionFieldsOf(supplement?.nutrition, language),
    timing: supplement?.timing ?? "",
    purchase_url: supplement?.purchase_url ?? "",
    affiliate_code: supplement?.affiliate_code ?? "",
    description: supplement?.description ?? "",
  }
}

/** Gives nothing for what the API would refuse. */
export function parseAmount(text: string): number | undefined {
  return parseNumber(text) || undefined
}

/** What the API receives for a new supplement. The fields are valid. */
export function supplementOf(fields: SupplementFields): NewSupplement {
  return {
    ...fields,
    name: fields.name.trim(),
    dose_amount: parseAmount(fields.dose_amount)!,
    nutrition: nutritionOf(fields.nutrition),
    strength: textOrNull(fields.strength),
    timing: textOrNull(fields.timing),
    purchase_url: textOrNull(fields.purchase_url),
    affiliate_code: textOrNull(fields.affiliate_code),
    description: textOrNull(fields.description),
  }
}

/** Only what changed: a new dose starts today, and the same one must not. */
export function changesOf(
  supplement: Supplement,
  fields: SupplementFields
): Changes {
  const changes: Changes = Object.fromEntries(
    Object.entries(supplementOf(fields)).filter(
      ([key, value]) =>
        key !== "nutrition" &&
        // The days are a list, always in the order of the week.
        JSON.stringify(value) !==
          JSON.stringify(supplement[key as keyof Supplement])
    )
  )
  const nutrition = nutritionOf(fields.nutrition)
  // The values were for the former unit.
  if (changes.dose_unit || !areSameValues(nutrition, supplement.nutrition)) {
    changes.nutrition = nutrition
  }
  return changes
}

// The rules of the API (src/domain/model/supplement.py), to answer without waiting for it. Each
// function gives the message to show, or nothing.

export function nameError(value: string): ErrorKey | undefined {
  if (!value.trim()) return "errors.name_missing"
}

export function amountError(value: string): ErrorKey | undefined {
  if (!value.trim()) return "errors.required"
  if (parseAmount(value) === undefined) return "errors.invalid_dose"
}

export function purchaseUrlError(value: string): ErrorKey | undefined {
  const url = value.trim()
  if (url && (url.length > 2048 || !/^https?:\/\/[^\s/?#]\S*$/i.test(url))) {
    return "errors.invalid_purchase_url"
  }
}

function textOrNull(value: string): string | null {
  return value.trim() || null
}
