import { expect, test } from "vitest"

import { nextMorning, parseThreshold } from "./restock-emails"

test.each([
  ["8", 8],
  ["365", 365],
  [" 45 ", 45],
  ["045", 45],
  ["7", undefined],
  ["366", undefined],
  ["", undefined],
  [" ", undefined],
  ["-30", undefined],
  ["30.5", undefined],
  ["30,5", undefined],
  ["1e2", undefined],
  ["trente", undefined],
])("the threshold « %s » is %s", (text, days) => {
  expect(parseThreshold(text)).toBe(days)
})

test.each([
  ["2026-12-24T06:59:00Z", "settings.thisMorning"],
  ["2026-12-24T07:00:00Z", "settings.tomorrowMorning"],
  ["2026-12-24T22:59:00Z", "settings.tomorrowMorning"],
  // Midnight in Paris.
  ["2026-12-24T23:00:00Z", "settings.thisMorning"],
  // In summer, Paris is two hours ahead.
  ["2026-07-01T05:59:00Z", "settings.thisMorning"],
  ["2026-07-01T06:00:00Z", "settings.tomorrowMorning"],
])("at %s, the next e-mails leave: %s", (now, morning) => {
  expect(nextMorning(new Date(now))).toBe(morning)
})
