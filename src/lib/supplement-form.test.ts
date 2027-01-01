import { describe, expect, test } from "vitest"

import {
  amountError,
  changesOf,
  fieldsOf,
  nameError,
  parseAmount,
  purchaseUrlError,
  supplementOf,
} from "./supplement-form"
import { WEEKDAYS } from "./weekdays"

const magnesium: Parameters<typeof changesOf>[0] = {
  id: "eb2b7666-3618-4ef7-93d8-a442d47e1eb9",
  owner_id: "b77d1e92-1b9b-4ce3-bc0e-5c133f634d5d",
  name: "Magnésium bisglycinate",
  strength: "100 mg de magnésium par gélule",
  dose_amount: 2,
  dose_unit: "capsule",
  intakes_per_day: 1,
  weekdays: [...WEEKDAYS],
  days_per_week: 7,
  timing: "Au coucher",
  description: "Plus doux pour le ventre que l'oxyde.",
  purchase_url: "https://boutique.example/",
  affiliate_code: "CAMILLE10",
  image_url:
    "http://localhost:8100/api/v1/default-images/magnesium-0a1b2c3d4e.webp",
  image_source: "automatic",
  default_image: null,
  nutrition: null,
}

test("an empty form starts with 1 capsule, once a day, every day", () => {
  expect(
    supplementOf({ ...fieldsOf(undefined, "fr"), name: " Zinc " })
  ).toEqual({
    name: "Zinc",
    dose_amount: 1,
    dose_unit: "capsule",
    intakes_per_day: 1,
    weekdays: [...WEEKDAYS],
    nutrition: null,
    strength: null,
    timing: null,
    purchase_url: null,
    affiliate_code: null,
    description: null,
  })
})

test("an amount is written with the comma or the point of the language", () => {
  const large = { ...magnesium, dose_amount: 1250.5 }
  expect(fieldsOf(large, "fr").dose_amount).toBe("1250,5")
  expect(fieldsOf(large, "en").dose_amount).toBe("1250.5")
})

describe("what changed", () => {
  const fields = fieldsOf(magnesium, "fr")

  test("is nothing when nothing did", () => {
    expect(changesOf(magnesium, fields)).toEqual({})
    // The same dose, written in another way.
    expect(changesOf(magnesium, { ...fields, dose_amount: "2,0" })).toEqual({})
  })

  test("is only what did, and `null` clears a field", () => {
    expect(
      changesOf(magnesium, {
        ...fields,
        name: "Magnésium",
        dose_amount: "2,5",
        timing: "  ",
      })
    ).toEqual({ name: "Magnésium", dose_amount: 2.5, timing: null })
  })

  test("can be the days, not their number only", () => {
    const some = { ...magnesium, weekdays: ["monday" as const] }

    expect(changesOf(some, fieldsOf(some, "fr"))).toEqual({})
    expect(
      changesOf(some, { ...fieldsOf(some, "fr"), weekdays: ["sunday"] })
    ).toEqual({ weekdays: ["sunday"] })
  })

  const whey = {
    ...magnesium,
    dose_unit: "scoop",
    nutrition: {
      energy_kcal: 113,
      carbs: 1.5,
      protein: 24,
      fiber: 0,
      fat: 1.2,
    },
  } as const

  test("can be the nutrition, or its end", () => {
    const fields = fieldsOf(whey, "fr")
    const { nutrition } = fields

    expect(changesOf(whey, fields)).toEqual({})
    expect(
      changesOf(whey, { ...fields, nutrition: { ...nutrition, fiber: "" } })
    ).toEqual({ nutrition: { ...whey.nutrition, fiber: null } })
    expect(
      changesOf(whey, {
        ...fields,
        nutrition: fieldsOf(magnesium, "fr").nutrition,
      })
    ).toEqual({ nutrition: null })
  })

  test("with another unit, the values are sent again", () => {
    const fields = fieldsOf(whey, "fr")

    expect(changesOf(whey, { ...fields, dose_unit: "gram" })).toEqual({
      dose_unit: "gram",
      nutrition: whey.nutrition,
    })
  })
})

test.each([
  ["1", 1],
  [" 0,5 ", 0.5],
  ["2.125", 2.125],
  [",5", 0.5],
  ["3,", 3],
  ["9999999,999", 9_999_999.999],
])("%j is the amount %d", (text, amount) => {
  expect(parseAmount(text)).toBe(amount)
  expect(amountError(text)).toBeUndefined()
})

test.each(["0", "0,000", "-1", "1,2345", "10000000", "1 000", "1e3", "deux"])(
  "%j is not an amount",
  (text) => {
    expect(amountError(text)).toBe("errors.invalid_dose")
  }
)

test("the name and the amount are required", () => {
  expect(nameError("  ")).toBe("errors.name_missing")
  expect(nameError("Zinc")).toBeUndefined()
  expect(amountError("")).toBe("errors.required")
})

test.each(["", "https://example.com", " HTTP://example.com/a?b=c#d "])(
  "%j can be the place to buy it",
  (url) => {
    expect(purchaseUrlError(url)).toBeUndefined()
  }
)

test.each([
  "example.com",
  "https://",
  "https:///a",
  "https://example.com/a b",
  "javascript:alert(1)",
  "ftp://example.com",
  `https://example.com/${"a".repeat(2048)}`,
])("%j cannot", (url) => {
  expect(purchaseUrlError(url)).toBe("errors.invalid_purchase_url")
})
