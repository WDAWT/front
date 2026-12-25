import { afterAll, beforeAll, describe, expect, test } from "vitest"

import i18n, { type Language } from "./i18n"
import { ageOf, badgeOf, textsOf } from "./notification"

const TODAY = "2026-12-24"

const AGES: Record<Language, [createdAt: string, text: string][]> = {
  fr: [
    ["2026-12-24T07:00:00Z", "aujourd'hui"],
    // Already the 24th in Paris.
    ["2026-12-23T23:30:00Z", "aujourd'hui"],
    ["2026-12-23T22:30:00Z", "il y a 1 j"],
    ["2026-12-22T07:00:00Z", "il y a 2 j"],
    ["2026-12-11T07:00:00Z", "il y a 13 j"],
    ["2026-12-10T07:00:00Z", "10 déc."],
    ["2025-11-02T07:00:00Z", "2 nov. 2025"],
  ],
  en: [
    ["2026-12-24T07:00:00Z", "today"],
    ["2026-12-23T07:00:00Z", "1 day ago"],
    ["2026-12-22T07:00:00Z", "2 days ago"],
    ["2026-12-10T07:00:00Z", "Dec 10"],
  ],
}

const REMINDER = {
  title: "Zinc : pense à en racheter",
  description: "La rupture de stock est estimée au 29 décembre 2026.",
}

describe.each(["fr", "en"] as const)("in %s", (language) => {
  let before: string
  beforeAll(async () => {
    before = i18n.language
    await i18n.changeLanguage(language)
  })
  afterAll(() => i18n.changeLanguage(before))

  test.each(AGES[language])("%s is « %s »", (createdAt, text) => {
    expect(ageOf(createdAt, TODAY, i18n)).toBe(text)
  })

  test("a reminder is in the language of the page", () => {
    expect(textsOf(REMINDER, "Zinc", i18n)).toEqual(
      language === "fr"
        ? REMINDER
        : {
            title: "Zinc: time to buy more",
            description: "See what you have left and when it runs out.",
          }
    )
  })

  test("what cannot be written again says that it is in French", () => {
    expect(textsOf(REMINDER, undefined, i18n)).toEqual(
      language === "fr" ? REMINDER : { ...REMINDER, lang: "fr" }
    )
  })
})

test.each([
  [0, undefined],
  [1, "1"],
  [9, "9"],
  [10, "9+"],
  [250, "9+"],
])("with %i unread, the bell shows %s", (unread, text) => {
  expect(badgeOf(unread)).toBe(text)
})
