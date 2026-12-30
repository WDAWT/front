import { afterAll, beforeAll, describe, expect, test } from "vitest"

import { doseAmount, doseFrequency, shortDoseFrequency, unitOf } from "./dose"
import i18n, { type Language } from "./i18n"
import { WEEKDAYS, type Weekday } from "./weekdays"

function dose(amount: number, unit: "capsule" | "drop" | "gram" | "scoop") {
  return {
    dose_amount: amount,
    dose_unit: unit,
    intakes_per_day: 1,
    weekdays: [...WEEKDAYS],
  }
}

/** « 1.1.1.. » is Monday, Wednesday and Friday. */
function rhythm(intakes_per_day: number, week: string) {
  const weekdays = WEEKDAYS.filter((_, index) => week[index] === "1")
  return { weekdays: weekdays as Weekday[], intakes_per_day }
}

const EXAMPLES: Record<
  Language,
  {
    amounts: [ReturnType<typeof dose>, string][]
    frequencies: [times: number, week: string, short: string, long: string][]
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
      [1, "1111111", "1 fois par jour", "1 fois par jour, tous les jours"],
      [2, "1111111", "2 fois par jour", "2 fois par jour, tous les jours"],
      [
        1,
        "111111.",
        "Sauf le dimanche",
        "1 fois par jour, tous les jours sauf le dimanche",
      ],
      [
        2,
        "11111..",
        "2 fois par jour, du lun. au ven.",
        "2 fois par jour, du lundi au vendredi",
      ],
      [
        1,
        "11.11..",
        "Lun., mar., jeu., ven.",
        "1 fois par jour, les lundi, mardi, jeudi et vendredi",
      ],
      [
        1,
        "1.1.1..",
        "Lun., mer., ven.",
        "1 fois par jour, les lundi, mercredi et vendredi",
      ],
      [1, "1111...", "Du lun. au jeu.", "1 fois par jour, du lundi au jeudi"],
      [1, ".....11", "Sam., dim.", "1 fois par jour, les samedi et dimanche"],
      // The two ends of a week are not in a row.
      [
        1,
        "1....11",
        "Lun., sam., dim.",
        "1 fois par jour, les lundi, samedi et dimanche",
      ],
      [3, "..1....", "3 fois par jour, mer.", "3 fois par jour, le mercredi"],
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
      [1, "1111111", "once a day", "once a day, every day"],
      [2, "1111111", "twice a day", "twice a day, every day"],
      [1, "111111.", "Except Sunday", "once a day, every day except Sunday"],
      [
        2,
        "11111..",
        "twice a day, from Mon to Fri",
        "twice a day, from Monday to Friday",
      ],
      [
        1,
        "1.1.1..",
        "Mon, Wed, Fri",
        "once a day, on Monday, Wednesday, and Friday",
      ],
      [3, "..1....", "3 times a day, Wed", "3 times a day, on Wednesday"],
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
    "%i a day on %s is « %s » on a card, « %s » elsewhere",
    (times, week, short, long) => {
      const dose = rhythm(times, week)
      expect(withoutHardSpaces(shortDoseFrequency(dose, i18n))).toBe(short)
      expect(withoutHardSpaces(doseFrequency(dose, i18n))).toBe(long)
    }
  )

  test.each(EXAMPLES[language].units)("beside %s, « %s »", (amount, text) => {
    expect(unitOf(amount, "capsule", i18n)).toBe(text)
  })
})
