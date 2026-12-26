import { afterEach, beforeEach, expect, test, vi } from "vitest"

import { daysBetween, dayTitle, longDate, shortDate, today } from "./dates"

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
  ["2026-01-24", "24 janv.", "Jan 24"],
  ["2026-01-23", "23 janv. 2026", "Jan 23, 2026"],
])("on December 24, 2026, %s is « %s » or “%s”", (day, french, english) => {
  expect(shortDate(day, "fr", "2026-12-24")).toBe(french)
  expect(shortDate(day, "en", "2026-12-24")).toBe(english)
})

test.each([
  ["2027-01-18", "18 janvier 2027", "January 18, 2027"],
  ["2026-12-29", "29 décembre", "December 29"],
  ["2025-12-29", "29 décembre 2025", "December 29, 2025"],
])("in 2026, %s is « %s » or “%s” in the sheet", (day, french, english) => {
  expect(longDate(day, "fr", "2026-12-24")).toBe(french)
  expect(longDate(day, "en", "2026-12-24")).toBe(english)
})

test("a purchase always has its year", () => {
  expect(longDate("2026-12-03", "fr")).toBe("3 décembre 2026")
  expect(longDate("2026-12-03", "en")).toBe("December 3, 2026")
})

test("the home page says which day it is", () => {
  const moment = new Date(2026, 11, 24, 14, 30)

  expect(dayTitle(moment, "fr")).toBe("Jeudi 24 décembre")
  expect(dayTitle(moment, "en")).toBe("Thursday, December 24")
})
