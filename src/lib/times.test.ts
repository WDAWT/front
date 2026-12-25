import { expect, test } from "vitest"

import {
  clockOf,
  countByHour,
  hourOf,
  hourText,
  startOfHour,
  timeText,
} from "./times"

test.each([
  ["08:00", "8:00 AM"],
  ["00:30", "12:30 AM"],
  ["12:05", "12:05 PM"],
  ["22:30", "10:30 PM"],
])("%s is “%s” in English", (time, english) => {
  expect(timeText(time, "fr")).toBe(time)
  // Its space does not break.
  expect(timeText(time, "en")).toBe(english.replace(" ", "\u00a0"))
})

test.each([
  [0, "0 h", "12 AM"],
  [6, "6 h", "6 AM"],
  [12, "12 h", "12 PM"],
  [18, "18 h", "6 PM"],
])("under the rack, %i is « %s » or “%s”", (hour, french, english) => {
  expect(hourText(hour, "fr")).toBe(french.replace(" ", "\u00a0"))
  expect(hourText(hour, "en")).toBe(english.replace(" ", "\u00a0"))
})

test("a meal counts in the hour when it starts", () => {
  const counts = countByHour(["00:00", "12:00", "12:59", "23:59"])

  expect(counts).toHaveLength(24)
  expect(counts[0]).toBe(1)
  expect(counts[12]).toBe(2)
  expect(counts[13]).toBe(0)
  expect(counts[23]).toBe(1)
})

test("hours go to the API and come back", () => {
  expect(startOfHour(8)).toBe("08:00")
  expect(hourOf("08:45")).toBe(8)
})

test("the clock is the one of the browser", () => {
  expect(clockOf(new Date(2026, 11, 24, 9, 5))).toBe("09:05")
})
