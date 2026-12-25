import { afterAll, beforeAll, describe, expect, test } from "vitest"

import { doseAmount, doseFrequency, shortDoseFrequency, unitOf } from "./dose"
import i18n, { type Language } from "./i18n"

function dose(amount: number, unit: "capsule" | "drop" | "gram" | "scoop") {
  return {
    dose_amount: amount,
    dose_unit: unit,
    intakes_per_day: 1,
    days_per_week: 7,
  }
}

function rhythm(intakes_per_day: number, days_per_week: number) {
  return { ...dose(1, "capsule"), intakes_per_day, days_per_week }
}

const EXAMPLES: Record<
  Language,
  {
    amounts: [ReturnType<typeof dose>, string][]
    frequencies: [times: number, days: number, short: string, long: string][]
    units: [amount: number | undefined, text: string][]
  }
> = {
  fr: {
    amounts: [
      [dose(1, "drop"), "1 goutte"],
      [dose(2, "capsule"), "2 gélules"],
      [dose(5, "gram"), "5 g"],
      [dose(0.5, "capsule"), "0,5 gélule"],
      [dose(1.5, "scoop"), "1,5 dose"],
      [dose(2.125, "scoop"), "2,125 doses"],
    ],
    frequencies: [
      [1, 7, "1 fois par jour", "1 fois par jour, tous les jours"],
      [2, 7, "2 fois par jour", "2 fois par jour, tous les jours"],
      [1, 4, "4 jours par semaine", "1 fois par jour, 4 jours par semaine"],
      [1, 1, "1 jour par semaine", "1 fois par jour, 1 jour par semaine"],
      [2, 5, "2 fois par jour, 5 j/7", "2 fois par jour, 5 jours par semaine"],
      [3, 1, "3 fois par jour, 1 j/7", "3 fois par jour, 1 jour par semaine"],
    ],
    units: [
      [undefined, "gélules"],
      [1, "gélule"],
      [1.5, "gélule"],
      [60, "gélules"],
    ],
  },
  en: {
    amounts: [
      [dose(1, "drop"), "1 drop"],
      [dose(2, "capsule"), "2 capsules"],
      [dose(5, "gram"), "5 g"],
      [dose(0.5, "capsule"), "0.5 capsules"],
      [dose(1.5, "scoop"), "1.5 scoops"],
      [dose(2.125, "scoop"), "2.125 scoops"],
    ],
    frequencies: [
      [1, 7, "once a day", "once a day, every day"],
      [2, 7, "twice a day", "twice a day, every day"],
      [1, 4, "4 days a week", "once a day, 4 days a week"],
      [1, 1, "1 day a week", "once a day, 1 day a week"],
      [2, 5, "twice a day, 5 days a week", "twice a day, 5 days a week"],
      [3, 1, "3 times a day, 1 day a week", "3 times a day, 1 day a week"],
    ],
    units: [
      [undefined, "capsules"],
      [1, "capsule"],
      [1.5, "capsules"],
      [60, "capsules"],
    ],
  },
}

/** The texts keep a number and its unit on the same line. */
function withoutHardSpaces(text: string): string {
  return text.replaceAll("\u00a0", " ")
}

describe.each(["fr", "en"] as const)("in %s", (language) => {
  let before: string
  beforeAll(async () => {
    before = i18n.language
    await i18n.changeLanguage(language)
  })
  afterAll(() => i18n.changeLanguage(before))

  test.each(EXAMPLES[language].amounts)("%o is « %s »", (dose, text) => {
    expect(withoutHardSpaces(doseAmount(dose, i18n))).toBe(text)
  })

  test.each(EXAMPLES[language].frequencies)(
    "%i a day and %i days a week is « %s » on a card, « %s » elsewhere",
    (times, days, short, long) => {
      const dose = rhythm(times, days)
      expect(withoutHardSpaces(shortDoseFrequency(dose, i18n))).toBe(short)
      expect(withoutHardSpaces(doseFrequency(dose, i18n))).toBe(long)
    }
  )

  test.each(EXAMPLES[language].units)("beside %s, « %s »", (amount, text) => {
    expect(unitOf(amount, "capsule", i18n)).toBe(text)
  })
})
