import { expect, test } from "vitest"

import { purchaseError } from "./purchase"

const TODAY = "2026-12-24"

test.each([
  ["2026-12-24", "60"],
  ["2024-02-29", "0,5"],
])("bought on %s, « %s » is fine", (purchased_on, quantity) => {
  expect(purchaseError({ purchased_on, quantity }, TODAY)).toBeUndefined()
})

test.each([
  ["", "60", "purchased_on", "errors.invalid_quantity"],
  ["2026-12-25", "60", "purchased_on", "errors.future_purchase"],
  ["12026-12-24", "60", "purchased_on", "errors.future_purchase"],
  ["2026-12-24", "", "quantity", "errors.invalid_quantity"],
  ["2026-12-24", "0", "quantity", "errors.invalid_quantity"],
  ["2026-12-24", "1,2345", "quantity", "errors.invalid_quantity"],
])(
  "« %s » and « %s » are refused",
  (purchased_on, quantity, field, message) => {
    expect(purchaseError({ purchased_on, quantity }, TODAY)).toEqual({
      field,
      message,
    })
  }
)
