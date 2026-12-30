import { expect, test } from "vitest"

import { inWeekOrder, WEEKDAYS, weekdayLabel, weekdayName } from "./weekdays"

test("the week starts on Monday, in both languages", () => {
  const names = (language: string, length: "long" | "narrow") =>
    WEEKDAYS.map((day) => weekdayName(day, language, length))

  expect(names("fr", "narrow").join("")).toBe("LMMJVSD")
  expect(names("en", "narrow").join("")).toBe("MTWTFSS")
  expect(names("fr", "long").at(0)).toBe("lundi")
  expect(names("en", "long").at(-1)).toBe("Sunday")
})

test("a button has the first letters of its day", () => {
  const labels = (language: string) =>
    WEEKDAYS.map((day) => weekdayLabel(day, language)).join(" ")

  expect(labels("fr")).toBe("Lun Mar Mer Jeu Ven Sam Dim")
  expect(labels("en")).toBe("Mon Tue Wed Thu Fri Sat Sun")
})

test("the days chosen in any order are in the order of the week", () => {
  expect(inWeekOrder(["sunday", "monday", "friday"])).toEqual([
    "monday",
    "friday",
    "sunday",
  ])
})
