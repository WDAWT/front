import { afterEach, beforeEach, expect, test, vi } from "vitest"

import {
  addDays,
  calendarPage,
  chartDay,
  chartMonth,
  dayInText,
  dayName,
  daysBetween,
  dayTitle,
  hourIn,
  longDate,
  monthName,
  nearDay,
  shortDate,
  shortWeekday,
  today,
  weekEnds,
} from "./dates"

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
  ["2026-12-24", 7, "2026-12-31"],
  ["2026-12-24", 8, "2027-01-01"],
  ["2026-12-24", -24, "2026-11-30"],
  // The clocks change in between.
  ["2026-03-28", 2, "2026-03-30"],
])("%s and %i days is %s", (day, count, end) => {
  expect(addDays(day, count)).toBe(end)
})

test.each([
  ["2027-01-18", "18 janv.", "Jan 18"],
  ["2027-11-24", "24 nov.", "Nov 24"],
  ["2027-11-25", "25 nov. 2027", "Nov 25, 2027"],
  ["2026-01-24", "24 janv.", "Jan 24"],
  ["2026-01-23", "23 janv. 2026", "Jan 23, 2026"],
  ["2027-01-01", "1er janv.", "Jan 1"],
])("on December 24, 2026, %s is « %s » or “%s”", (day, french, english) => {
  expect(shortDate(day, "fr", "2026-12-24")).toBe(french)
  expect(shortDate(day, "en", "2026-12-24")).toBe(english)
})

test("under a chart, a day is short, and a month too", () => {
  expect(chartDay("2026-12-01", "fr")).toBe("1er déc.")
  expect(chartDay("2025-12-24", "fr")).toBe("24 déc.")
  expect(chartDay("2025-12-24", "en")).toBe("Dec 24")
  expect(chartMonth("2026-12-01", "fr")).toBe("déc.")
  expect(chartMonth("2026-12-01", "en")).toBe("Dec")
  expect(chartMonth("2026-12-01", "fr", true)).toMatch(/^déc\.\s26$/)
  expect(monthName("2026-12-01", "fr")).toMatch(/^Décembre\s2026$/)
  expect(monthName("2026-12-01", "en")).toMatch(/^December\s2026$/)
})

test.each([
  ["2026-12-22", "mar. 22 déc.", "Tue, Dec 22"],
  ["2026-01-24", "sam. 24 janv.", "Sat, Jan 24"],
  ["2026-01-23", "ven. 23 janv. 2026", "Fri, Jan 23, 2026"],
])("in a table, %s is « %s » or “%s”", (day, french, english) => {
  const plain = (text: string) => text.replace(/\s/g, " ")
  expect(plain(nearDay(day, "fr", "2026-12-24"))).toBe(french)
  expect(plain(nearDay(day, "en", "2026-12-24"))).toBe(english)
})

test.each([
  ["2027-01-18", "18 janvier 2027", "January 18, 2027"],
  ["2026-12-29", "29 décembre", "December 29"],
  ["2025-12-29", "29 décembre 2025", "December 29, 2025"],
  ["2027-01-01", "1er janvier 2027", "January 1, 2027"],
  ["2026-12-11", "11 décembre", "December 11"],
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
  const newYear = new Date(2027, 0, 1, 9)
  expect(dayTitle(newYear, "fr")).toBe("Vendredi 1er janvier")
  expect(dayTitle(newYear, "en")).toBe("Friday, January 1")
})

test.each([
  ["2026-12-23", "Mercredi 23 décembre", "Wednesday, December 23"],
  ["2025-12-31", "Mercredi 31 décembre 2025", "Wednesday, December 31, 2025"],
  ["2026-06-01", "Lundi 1er juin", "Monday, June 1"],
])("in 2026, the day %s is « %s » or “%s”", (day, french, english) => {
  expect(withoutHardSpaces(dayName(day, "fr", "2026-12-24"))).toBe(french)
  expect(withoutHardSpaces(dayName(day, "en", "2026-12-24"))).toBe(english)
})

test("a line ends after the comma of a date, and nowhere else in it", () => {
  expect(dayName("2026-12-23", "fr", "2026-12-24")).not.toContain(" ")
  expect(dayName("2026-12-23", "en", "2026-12-24")).toBe(
    "Wednesday, December\u00a023"
  )
})

test.each([
  ["2026-12-25", "vendredi 25 décembre", "Friday, December 25"],
  ["2027-01-01", "vendredi 1er janvier", "Friday, January 1"],
  ["2027-11-24", "mercredi 24 novembre", "Wednesday, November 24"],
  ["2027-11-25", "jeudi 25 novembre 2027", "Thursday, November 25, 2027"],
  ["2026-01-23", "vendredi 23 janvier 2026", "Friday, January 23, 2026"],
])(
  "on December 24, 2026, a sentence says %s « %s » or “%s”",
  (day, french, english) => {
    const text = (language: string) => dayInText(day, language, "2026-12-24")
    expect(withoutHardSpaces(text("fr"))).toBe(french)
    expect(withoutHardSpaces(text("en"))).toBe(english)
  }
)

test("a page of a calendar has three lines", () => {
  expect(calendarPage("2026-12-25", "fr")).toEqual({
    month: "déc.",
    date: "25",
    weekday: "ven.",
  })
  expect(calendarPage("2027-01-01", "en")).toEqual({
    month: "Jan",
    date: "1",
    weekday: "Fri",
  })
})

test.each([
  ["2026-12-24T23:00:00Z", 0],
  ["2026-12-24T22:59:00Z", 23],
  ["2026-07-01T10:00:00Z", 12],
])("at %s, the clocks of Paris say %i", (moment, hour) => {
  expect(hourIn("Europe/Paris", new Date(moment))).toBe(hour)
})

test("a short weekday has a capital and no dot", () => {
  expect(shortWeekday("2026-12-18", "fr")).toBe("Ven")
  expect(shortWeekday("2026-12-18", "en")).toBe("Fri")
})

test.each([
  ["2026-12-07", ["7", "13 décembre"], ["December 7", "13"]],
  // The month changes.
  ["2026-11-30", ["30 novembre", "6 décembre"], ["November 30", "December 6"]],
  // The year changes: the one of the Monday counts.
  ["2026-12-28", ["28 décembre", "3 janvier"], ["December 28", "January 3"]],
  ["2025-12-08", ["8", "14 décembre 2025"], ["December 8", "14, 2025"]],
  ["2026-06-01", ["1er", "7 juin"], ["June 1", "7"]],
  ["2026-10-26", ["26 octobre", "1er novembre"], ["October 26", "November 1"]],
])("in 2026, the week of %s goes from %j or %j", (monday, french, english) => {
  const ends = (language: string) =>
    Object.values(weekEnds(monday, language, "2026-12-24")).map(
      withoutHardSpaces
    )
  expect(ends("fr")).toEqual(french)
  expect(ends("en")).toEqual(english)
})

test("the months of a week can be short", () => {
  const ends = (language: string) =>
    Object.values(weekEnds("2026-11-30", language, "2026-12-24", "short")).map(
      withoutHardSpaces
    )
  expect(ends("fr")).toEqual(["30 nov.", "6 déc."])
  expect(ends("en")).toEqual(["Nov 30", "Dec 6"])
})

const withoutHardSpaces = (text: string) => text.replace(/\u00a0/g, " ")
