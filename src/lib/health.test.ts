import { afterAll, beforeAll, describe, expect, test } from "vitest"

import type { HealthEntry, HealthPeriods } from "@/api/health"

import {
  deleteTitle,
  entryName,
  ruleKey,
  sleepText,
  sorenessLine,
  sorenessText,
  summaryText,
  timeSlept,
  toFillKey,
} from "./health"
import i18n, { type Language } from "./i18n"

const TODAY = "2026-12-24"
const DAY = { period: "day", starts_on: "2026-12-23" } as const
const WEEK = { period: "week", starts_on: "2026-12-07" } as const

const withoutHardSpaces = (text?: string) => text?.replace(/\u00a0/g, " ")

describe.each<{
  language: Language
  names: string[]
  questions: string[]
  times: string[]
  sleep: string[]
  summaries: string[]
  soreness: string[]
}>([
  {
    language: "fr",
    names: ["Mercredi 23 décembre", "Semaine du 7 au 13 décembre"],
    questions: [
      "Supprimer la fiche du mercredi 23 décembre ?",
      "Supprimer la fiche de la semaine du 7 au 13 décembre ?",
    ],
    times: ["0 min", "45 min", "7 h", "7 h 05", "7 h 20", "24 h"],
    sleep: [
      "7 h 20 de sommeil",
      "7 h 20 de sommeil par nuit",
      "Durée du sommeil non notée",
    ],
    summaries: [
      "7 h 20 de sommeil",
      "7 h 20 de sommeil, 64,2 kg",
      "Durée du sommeil non notée, 65 kg",
    ],
    soreness: ["Courbatures : jambes, Dos", "Courbatures : oui"],
  },
  {
    language: "en",
    names: ["Wednesday, December 23", "Week of December 7 to 13"],
    questions: [
      "Delete the entry for Wednesday, December 23?",
      "Delete the entry for the week of December 7 to 13?",
    ],
    times: ["0 min", "45 min", "7 h", "7 h 05 min", "7 h 20 min", "24 h"],
    sleep: [
      "7 h 20 min of sleep",
      "7 h 20 min of sleep a night",
      "Hours of sleep not noted",
    ],
    summaries: [
      "7 h 20 min of sleep",
      "7 h 20 min of sleep, 64.2 kg",
      "Hours of sleep not noted, 65 kg",
    ],
    soreness: ["Soreness: Jambes, Dos", "Soreness: yes"],
  },
])("in $language", ({ language, sleep, summaries, ...others }) => {
  const { names, questions, times, soreness } = others
  let before: string
  beforeAll(async () => {
    before = i18n.language
    await i18n.changeLanguage(language)
  })
  afterAll(() => i18n.changeLanguage(before))

  test("an entry has the name of its day or of its week", () => {
    expect(
      [DAY, WEEK].map((entry) =>
        withoutHardSpaces(entryName(entry, i18n, TODAY))
      )
    ).toEqual(names)
  })

  test("the question before the deletion names it", () => {
    expect(
      [DAY, WEEK].map((entry) =>
        withoutHardSpaces(deleteTitle(entry, i18n, TODAY))
      )
    ).toEqual(questions)
  })

  test("the time slept has no useless figure", () => {
    expect(
      [0, 45, 420, 425, 440, 1440].map((minutes) =>
        withoutHardSpaces(timeSlept(minutes, i18n.t))
      )
    ).toEqual(times)
  })

  test("the sleep of a week is the one of a night", () => {
    expect(
      [
        { period: "day", sleep_minutes: 440 } as const,
        { period: "week", sleep_minutes: 440 } as const,
        { period: "day", sleep_minutes: null } as const,
      ].map((entry) => withoutHardSpaces(sleepText(entry, i18n.t)))
    ).toEqual(sleep)
  })

  test("the weight follows it, only when there is one", () => {
    expect(
      [
        { ...DAY, sleep_minutes: 440, weight_kg: null },
        { ...DAY, sleep_minutes: 440, weight_kg: 64.2 },
        { ...DAY, sleep_minutes: null, weight_kg: 65 },
      ].map((entry) => withoutHardSpaces(summaryText(entry, i18n)))
    ).toEqual(summaries)
  })

  test("a card says where it is sore", () => {
    expect(
      ["Jambes, Dos", null].map((soreness_areas) =>
        withoutHardSpaces(
          sorenessLine({ has_soreness: true, soreness_areas }, i18n)
        )
      )
    ).toEqual(soreness)
  })
})

test.each([
  [null, null, "No answer", undefined],
  [false, null, "None", undefined],
  [true, null, "Yes", "Soreness: yes"],
  [true, "Left calf", "Left calf", "Soreness: Left calf"],
])(
  "soreness %s with the areas %s is “%s”",
  (has_soreness, soreness_areas, text, line) => {
    const soreness = { has_soreness, soreness_areas }
    expect(sorenessText(soreness, i18n.t)).toBe(text)
    expect(withoutHardSpaces(sorenessLine(soreness, i18n))).toBe(line)
  }
)

/** « x » for each one that is filled in, from the newest to the oldest. */
const periodsOf = (period: "day" | "week", filled: string) =>
  ({
    period,
    items: [...filled].map((each, index) => ({
      starts_on: `2026-12-${24 - index}`,
      entry: each === "x" ? ({} as HealthEntry) : null,
    })),
  }) satisfies HealthPeriods

test.each([
  ["day", ".......", 0, "health.fillFirst"],
  ["week", "..", 0, "health.fillFirst"],
  // The older ones are of another frequency.
  ["day", ".......", 3, "health.fillToday"],
  ["day", ".xxxxxx", 6, "health.fillToday"],
  ["day", "xxx.xxx", 6, "health.catchUpDay"],
  ["day", "xxxxxxx", 9, undefined],
  ["week", ".x", 1, "health.fillThisWeek"],
  ["week", "x.", 1, "health.catchUpWeek"],
  ["week", "xx", 2, undefined],
] as const)(
  "by %s, with %s and %i entries, the first card is %s",
  (period, filled, total, key) => {
    expect(toFillKey(periodsOf(period, filled), total)).toBe(key)
  }
)

test("the rule says how often, and who reads", () => {
  expect(
    (["daily", "weekly"] as const).flatMap((frequency) =>
      [true, false].map((isShared) => ruleKey(frequency, isShared))
    )
  ).toEqual([
    "health.dailyShared",
    "health.dailyPrivate",
    "health.weeklyShared",
    "health.weeklyPrivate",
  ])
})
