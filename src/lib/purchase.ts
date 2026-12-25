import type { ErrorKey } from "./errors"
import { parseAmount } from "./supplement-form"

/** What the fields hold: a day of the API, or nothing, and a number written as people do. */
export type PurchaseFields = { purchased_on: string; quantity: string }

export type PurchaseError = { field: keyof PurchaseFields; message: ErrorKey }

/** The rules of the API (src/domain/model/restock.py), to answer without waiting for it. */
export function purchaseError(
  { purchased_on: day, quantity }: PurchaseFields,
  today: string
): PurchaseError | undefined {
  if (!day) return { field: "purchased_on", message: "errors.invalid_quantity" }
  // Written this way, days are in the order of the alphabet, up to the year 9999.
  if (day > today || day.length > today.length) {
    return { field: "purchased_on", message: "errors.future_purchase" }
  }
  if (parseAmount(quantity) === undefined) {
    return { field: "quantity", message: "errors.invalid_quantity" }
  }
}
