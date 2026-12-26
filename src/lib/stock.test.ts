import { afterAll, beforeAll, describe, expect, test } from "vitest"

import i18n, { type Language } from "./i18n"
import {
  stockAmount,
  stockCountdown,
  stockEnd,
  stockLevel,
  toBuyAgain,
} from "./stock"

const TODAY = "2026-12-24"

test.each([
  [null, "none"],
  ["2026-12-21", "out"],
  ["2026-12-24", "out"],
  ["2026-12-25", "low"],
  ["2026-12-31", "low"],
  ["2027-01-01", "ok"],
])("what runs out on %s is %s", (runs_out_on, level) => {
  expect(stockLevel({ runs_out_on }, TODAY)).toBe(level)
})

test("what to buy again starts with the most urgent", () => {
  const days = ["2027-01-01", "2026-12-31", null, "2026-12-20", "2026-12-25"]
  const supplements = days.map((runs_out_on) => ({ runs_out_on }))

  expect(toBuyAgain(supplements, TODAY).map((one) => one.runs_out_on)).toEqual([
    "2026-12-20",
    "2026-12-25",
    "2026-12-31",
  ])
})

const EXAMPLES: Record<
  Language,
  {
    amounts: [left: number, text: string][]
    ends: [day: string, text: string][]
    countdowns: [day: string, text: string][]
  }
> = {
  fr: {
    amounts: [
      [0, "0 gélule"],
      [1.94, "1,9 gélule"],
      [1.96, "2 gélules"],
      [9.96, "10 gélules"],
      [10.4, "10 gélules"],
      [1250, "1 250 gélules"],
    ],
    ends: [
      ["2026-12-24", "Épuisé"],
      ["2026-12-25", "Fin dans 1 jour"],
      ["2026-12-29", "Fin dans 5 jours"],
      ["2027-01-18", "Fin le 18 janv."],
    ],
    countdowns: [
      ["2026-12-21", "épuisé depuis 3 jours"],
      ["2026-12-23", "épuisé depuis 1 jour"],
      ["2026-12-24", "épuisé aujourd'hui"],
      ["2026-12-25", "dans 1 jour"],
      ["2027-01-18", "dans 25 jours"],
    ],
  },
  en: {
    amounts: [
      [0, "0 capsules"],
      [1, "1 capsule"],
      [1.94, "1.9 capsules"],
      [1250, "1,250 capsules"],
    ],
    ends: [
      ["2026-12-24", "Out of stock"],
      ["2026-12-25", "Ends in 1 day"],
      ["2026-12-29", "Ends in 5 days"],
      ["2027-01-18", "Ends Jan 18"],
    ],
    countdowns: [
      ["2026-12-21", "out for 3 days"],
      ["2026-12-23", "out for 1 day"],
      ["2026-12-24", "out today"],
      ["2026-12-25", "in 1 day"],
      ["2027-01-18", "in 25 days"],
    ],
  },
}

/** The texts and `Intl` keep a number and its unit on the same line. */
function withoutHardSpaces(text: string): string {
  return text.replaceAll(/[\u00a0\u202f]/g, " ")
}

describe.each(["fr", "en"] as const)("in %s", (language) => {
  let before: string
  beforeAll(async () => {
    before = i18n.language
    await i18n.changeLanguage(language)
  })
  afterAll(() => i18n.changeLanguage(before))

  const stock = {
    estimated_stock: 0,
    runs_out_on: TODAY,
    dose_unit: "capsule",
  } as const

  test.each(EXAMPLES[language].amounts)("%d left is « %s »", (left, text) => {
    const amount = stockAmount({ ...stock, estimated_stock: left }, i18n)
    expect(withoutHardSpaces(amount)).toBe(text)
  })

  test.each(EXAMPLES[language].ends)("%s is « %s »", (day, text) => {
    const end = stockEnd({ ...stock, runs_out_on: day }, TODAY, i18n)
    expect(withoutHardSpaces(end)).toBe(text)
  })

  test.each(EXAMPLES[language].countdowns)(
    "in the sheet, %s is « %s »",
    (day, text) => {
      const countdown = stockCountdown(day, TODAY, i18n)
      expect(withoutHardSpaces(countdown)).toBe(text)
    }
  )
})
