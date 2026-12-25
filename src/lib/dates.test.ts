import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { daysBetween, shortDate, today } from "./dates"

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

test.each([
  ["2026-12-24T22:59:00Z", "2026-12-24"],
  ["2026-12-24T23:01:00Z", "2026-12-25"],
  // In summer, Paris is two hours ahead.
  ["2026-07-01T22:01:00Z", "2026-07-02"],
])("at %s, it is %s in Paris", (now, day) => {
  vi.setSystemTime(now)
  expect(today()).toBe(day)
})

test.each([
  ["2026-12-24", "2026-12-24", 0],
  ["2026-12-24", "2027-01-18", 25],
  ["2026-12-24", "2026-12-21", -3],
  // The clocks change in between.
  ["2026-03-28", "2026-03-30", 2],
])("from %s to %s, there are %i days", (start, end, days) => {
  expect(daysBetween(start, end)).toBe(days)
})

test.each([
  ["2027-01-18", "18 janv.", "Jan 18"],
  ["2027-11-24", "24 nov.", "Nov 24"],
  ["2027-11-25", "25 nov. 2027", "Nov 25, 2027"],
])("on December 24, 2026, %s is « %s » or “%s”", (day, french, english) => {
  expect(shortDate(day, "fr", "2026-12-24")).toBe(french)
  expect(shortDate(day, "en", "2026-12-24")).toBe(english)
})
