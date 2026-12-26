import { describe, expect, test } from "vitest"

import type { HealthAnswers, HealthEntry, HealthPeriods } from "@/api/health"

import {
  answersOf,
  canChoose,
  changesOf,
  firstPeriod,
  hasAnswer,
  hasArea,
  healthFieldsOf,
  nightKey,
  sleepError,
  toggleArea,
} from "./health-form"

const NOTHING: HealthAnswers = {
  sleep_minutes: null,
  sleep_quality: null,
  digestion_quality: null,
  stress_level: null,
  pain_level: null,
  fatigue_level: null,
  has_soreness: null,
  soreness_areas: null,
  notes: null,
}
const ENTRY: HealthAnswers = {
  sleep_minutes: 425,
  sleep_quality: 7,
  digestion_quality: 8,
  stress_level: 0,
  pain_level: 1,
  fatigue_level: 4,
  has_soreness: true,
  soreness_areas: "Jambes, bas du dos",
  notes: "Séance jambes hier soir.",
}

test("an entry comes back from its fields as it was", () => {
  expect(healthFieldsOf(ENTRY)).toMatchObject({ hours: "7", minutes: "05" })
  expect(answersOf(healthFieldsOf(ENTRY))).toEqual(ENTRY)
  expect(answersOf(healthFieldsOf())).toEqual(NOTHING)
})

test.each([
  ["", "", null],
  ["7", "", 420],
  ["", "45", 45],
  ["0", "", 0],
  ["07", "5", 425],
])("« %s » h « %s » min are %s minutes", (hours, minutes, expected) => {
  const fields = { ...healthFieldsOf(), hours, minutes }
  expect(answersOf(fields).sleep_minutes).toBe(expected)
})

test.each([
  ["24", "", undefined],
  ["23", "59", undefined],
  ["", "", undefined],
  ["24", "1", "errors.sleep_too_long"],
  ["25", "", "errors.sleep_too_long"],
  ["7", "60", "errors.sleep_too_long"],
])("the error of « %s » h « %s » min is %s", (hours, minutes, error) => {
  expect(sleepError({ hours, minutes })).toBe(error)
})

test.each([false, null])("the areas go away with the answer %s", (sore) => {
  const fields = { ...healthFieldsOf(ENTRY), has_soreness: sore }
  expect(answersOf(fields)).toMatchObject({
    has_soreness: sore,
    soreness_areas: null,
  })
})

describe("one answer is needed", () => {
  test.each([
    ["nothing", {}, false],
    ["only spaces", { notes: "  " }, false],
    // They are only sent with « Oui ».
    ["areas alone", { soreness_areas: "Dos" }, false],
    ["a zero", { pain_level: 0 }, true],
    ["« Non »", { has_soreness: false }, true],
    ["no sleep at all", { hours: "0" }, true],
    ["a note", { notes: "Rhume" }, true],
  ])("with %s", (_, fields, expected) => {
    expect(hasAnswer({ ...healthFieldsOf(), ...fields })).toBe(expected)
  })
})

test("only what changes is sent, and what is taken back is null", () => {
  expect(changesOf(ENTRY, ENTRY)).toEqual({})
  expect(
    changesOf(ENTRY, { ...ENTRY, stress_level: null, notes: "Repos" })
  ).toEqual({ stress_level: null, notes: "Repos" })
})

describe("the common areas", () => {
  test.each([
    ["", "Dos", "Dos"],
    ["Jambes", "Dos", "Jambes, dos"],
    ["Mollet gauche ,", "Dos", "Mollet gauche, dos"],
    ["Jambes, dos", "Dos", "Jambes"],
    ["Jambes, dos, bras", "Jambes", "dos, bras"],
    // It is not the same area.
    ["Bas du dos", "Dos", "Bas du dos, dos"],
  ])("« %s » and « %s » give « %s »", (text, area, expected) => {
    expect(toggleArea(text, area)).toBe(expected)
  })

  test("are found whatever their case", () => {
    expect(hasArea("jambes, DOS", "Dos")).toBe(true)
    expect(hasArea("Bas du dos", "Dos")).toBe(false)
  })

  test("never go over what the API accepts", () => {
    const long = "a".repeat(497)
    expect(toggleArea(long, "Dos")).toBe(long)
    expect(toggleArea(long.slice(2), "Dos")).toHaveLength(500)
  })
})

describe("the days of the form", () => {
  const entry = {} as HealthEntry
  const periodsOf = (...entries: (HealthEntry | null)[]): HealthPeriods => ({
    period: "day",
    items: entries.map((entry, index) => ({
      starts_on: `2026-12-${24 - index}`,
      entry,
    })),
  })

  test("it starts with the last one that is not filled in", () => {
    const startOf = (periods: HealthPeriods) => firstPeriod(periods).starts_on
    expect(startOf(periodsOf(null, entry, null))).toBe("2026-12-24")
    expect(startOf(periodsOf(entry, null, null))).toBe("2026-12-23")
    expect(startOf(periodsOf(entry, entry))).toBe("2026-12-24")
  })

  test("an older entry, or one of the other frequency, has no choice", () => {
    const periods = periodsOf(null, entry)
    expect(canChoose(periods, { period: "day", starts_on: "2026-12-23" })).toBe(
      true
    )
    expect(canChoose(periods, { period: "day", starts_on: "2026-12-10" })).toBe(
      false
    )
    expect(
      canChoose(periods, { period: "week", starts_on: "2026-12-23" })
    ).toBe(false)
  })

  test("the night is the one before the day", () => {
    const periods = periodsOf(null, null)
    expect(nightKey({ period: "day", starts_on: "2026-12-24" }, periods)).toBe(
      "health.lastNight"
    )
    expect(nightKey({ period: "day", starts_on: "2026-12-23" }, periods)).toBe(
      "health.nightBefore"
    )
    expect(nightKey({ period: "week", starts_on: "2026-12-21" }, periods)).toBe(
      "health.averageNight"
    )
  })
})
