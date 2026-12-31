import { describe, expect, test } from "vitest"

import {
  BLANK_HEALTH,
  canStartAtZero,
  HEALTH_TEMPLATES,
  healthChartOf,
  healthFieldsOfChart,
  healthFieldsOfTemplate,
  healthGoalError,
  isFull,
  withHealthPicked,
  type HealthChartFields,
} from "./health-chart-form"
import { HEALTH_INDICATORS, type HealthChart } from "./health-chart"

const fields = (changes: Partial<HealthChartFields> = {}) => ({
  ...BLANK_HEALTH,
  ...changes,
})

test("every template can be saved as it is", () => {
  for (const template of HEALTH_TEMPLATES) {
    const { indicators } = healthFieldsOfTemplate(template)
    expect(indicators.length).toBeGreaterThan(0)
    expect(isFull([...indicators, "weight"])).toBe(template === "scores")
    // The API keeps this order.
    expect(
      HEALTH_INDICATORS.filter((name) => indicators.includes(name))
    ).toEqual(indicators)
  }
})

describe("the indicators", () => {
  test("come and go in the order of the form", () => {
    const one = withHealthPicked(
      fields({ indicators: ["pain_level"] }),
      "weight"
    )
    expect(one.indicators).toEqual(["weight", "pain_level"])
    expect(withHealthPicked(one, "pain_level").indicators).toEqual(["weight"])
  })

  test("are never none", () => {
    expect(withHealthPicked(fields(), "weight").indicators).toEqual(["weight"])
  })

  test("are six at most", () => {
    const six = HEALTH_INDICATORS.slice(0, 6)
    expect(
      withHealthPicked(fields({ indicators: six }), "fatigue_level").indicators
    ).toEqual(six)
  })

  test("take the goal with them", () => {
    const start = fields({ indicators: ["weight", "pain_level"], goal: "62" })
    expect(withHealthPicked(start, "stress_level").goal).toBe("62")
    expect(withHealthPicked(start, "weight").goal).toBe("")
  })
})

describe("the goal", () => {
  test("of a sleep is typed in hours, and saved in minutes", () => {
    const sleep = fields({ indicators: ["sleep_duration"], goal: "7,5" })
    expect(healthChartOf(sleep).goal).toBe(450)
    const saved = { ...healthChartOf(sleep), id: "chart" } as HealthChart
    expect(healthFieldsOfChart(saved, "fr").goal).toBe("7,5")
  })

  test("of a sleep comes back to the same minute", () => {
    for (let minutes = 1; minutes <= 1440; minutes++) {
      const chart = { ...BLANK_HEALTH, id: "chart", goal: minutes }
      const typed = healthFieldsOfChart(
        { ...chart, indicators: ["sleep_duration"] } as unknown as HealthChart,
        "en"
      )
      expect(healthChartOf(typed).goal).toBe(minutes)
    }
  })

  test("of a weight stays as it is", () => {
    expect(healthChartOf(fields({ goal: "62.5" })).goal).toBe(62.5)
    expect(healthChartOf(fields()).goal).toBeNull()
  })

  test.each<[Partial<HealthChartFields>, string | undefined]>([
    [{ goal: "" }, undefined],
    [{ goal: "62,5" }, undefined],
    [{ goal: "0" }, "errors.invalid_goal"],
    [{ goal: "beaucoup" }, "errors.invalid_goal"],
    [{ goal: "501" }, "healthChartForm.goalOver_kilograms"],
    [
      { goal: "25", indicators: ["sleep_duration"] },
      "healthChartForm.goalOver_minutes",
    ],
    [{ goal: "24", indicators: ["sleep_duration"] }, undefined],
    [
      { goal: "11", indicators: ["pain_level"] },
      "healthChartForm.goalOver_score",
    ],
    [{ goal: "10", indicators: ["pain_level"] }, undefined],
  ])("%j is checked: %s", (changes, error) => {
    expect(healthGoalError(fields(changes))).toBe(error)
  })
})

test("only a scale that can start elsewhere offers to start from 0", () => {
  expect(canStartAtZero(fields())).toBe(true)
  expect(canStartAtZero(fields({ form: "bar" }))).toBe(false)
  expect(canStartAtZero(fields({ unit: "percent" }))).toBe(false)
  expect(canStartAtZero(fields({ indicators: ["pain_level"] }))).toBe(false)
  expect(
    canStartAtZero(fields({ indicators: ["sleep_duration", "pain_level"] }))
  ).toBe(true)
})
