import { describe, expect, test } from "vitest"

import { drawHealth, timeScale } from "./health-chart-drawing"
import {
  drawnHealth,
  type HealthChart,
  type HealthIndicator,
} from "./health-chart"

type Dot = [day: string, value: number, change?: number | null]

/** Ten days: a place is easy to compute. */
const TIME = {
  starts_on: "2026-12-14",
  ends_on: "2026-12-24",
  by: "entry" as const,
}

const LOOKS = {
  form: "line",
  unit: "real",
  goal: null,
  points: true,
  trend: false,
  zero: false,
} satisfies Partial<HealthChart>

function drawnOf(
  curves: Partial<Record<HealthIndicator, Dot[]>>,
  changes: Partial<HealthChart> = {},
  {
    by = TIME.by,
    size = 4 as const,
  }: { by?: "entry" | "week"; size?: 4 | 6 } = {}
) {
  const all = Object.entries(curves).map(([indicator, dots]) => ({
    indicator: indicator as HealthIndicator,
    points: dots.map(([day, value, change = 0]) => ({
      day,
      value,
      change,
      entry_period: null,
    })),
    average: null,
    lowest: null,
    highest: null,
  }))
  const indicators = all.map(({ indicator }) => indicator)
  return drawHealth(
    { ...TIME, by },
    { ...LOOKS, indicators, ...changes },
    drawnHealth(all, {}),
    size
  )
}

const ticksOf = ({ panels }: ReturnType<typeof drawHealth>) =>
  panels.map(({ ticks }) => ticks.map(({ value }) => value))

describe("the scale of a time", () => {
  test.each([
    ["has round hours", [380, 510], false, 4, [360, 420, 480, 540]],
    [
      "has half hours when they are close",
      [400, 460],
      false,
      4,
      [390, 405, 420, 435, 450, 465],
    ],
    ["has fewer steps with less room", [380, 510], false, 2, [360, 480, 600]],
    ["starts from 0", [380, 510], true, 4, [0, 180, 360, 540]],
    [
      "leaves some room around the same nights",
      [430, 440],
      false,
      4,
      [405, 420, 435, 450, 465],
    ],
    ["is there without a night", [], false, 4, [0, 15, 30, 45, 60]],
  ])("%s", (_, values, hasZero, most, ticks) => {
    expect(timeScale(values, { hasZero, most })).toEqual(ticks)
  })

  test("holds every night, in a few steps", () => {
    for (const [low, high] of [
      [0, 1440],
      [1, 2],
      [300, 301],
      [240, 720],
    ]) {
      for (const most of [2, 4]) {
        const ticks = timeScale([low, high], { hasZero: false, most })
        expect(ticks[0]).toBeLessThanOrEqual(low)
        expect(ticks.at(-1)).toBeGreaterThanOrEqual(high)
        expect(ticks.length).toBeLessThanOrEqual(most + 2)
      }
    }
  })
})

test("two units never share a scale, and follow the same days", () => {
  const { panels, stops } = drawnOf({
    weight: [
      ["2026-12-14", 64],
      ["2026-12-24", 65],
    ],
    sleep_duration: [["2026-12-19", 440]],
    stress_level: [["2026-12-19", 5]],
    pain_level: [["2026-12-24", 0]],
  })
  expect(panels.map(({ indicators }) => indicators)).toEqual([
    ["weight"],
    ["sleep_duration"],
    ["stress_level", "pain_level"],
  ])
  expect(stops.map(({ x }) => x)).toEqual([2, 50, 98])
  // Each one at its own height, on the day that they share.
  expect(panels[1].marks[0].marks[0].x).toBe(50)
  expect(panels[2].marks[0].marks[0]).toMatchObject({ x: 50, y: 50 })
  expect(panels[2].marks[1].marks[0]).toMatchObject({ x: 98, y: 100 })
})

test("a note always goes from 0 to 10", () => {
  const dots: Dot[] = [
    ["2026-12-14", 6],
    ["2026-12-24", 7],
  ]
  expect(ticksOf(drawnOf({ stress_level: dots }))).toEqual([
    [0, 2, 4, 6, 8, 10],
  ])
  expect(ticksOf(drawnOf({ stress_level: dots }, {}, { size: 6 }))).toEqual([
    [0, 5, 10],
  ])
})

test("the changes share one scale, and start with the first answer", () => {
  const { panels } = drawnOf(
    {
      weight: [
        ["2026-12-14", 64, 0],
        ["2026-12-24", 65, 1.6],
      ],
      pain_level: [
        ["2026-12-14", 0, null],
        ["2026-12-19", 2, 0],
        ["2026-12-24", 1, -50],
      ],
    },
    { unit: "percent" }
  )
  expect(panels).toHaveLength(1)
  expect(panels[0].marks[1].marks.map(({ day }) => day)).toEqual([
    "2026-12-19",
    "2026-12-24",
  ])
  expect(panels[0].ticks.find(({ isBase }) => isBase)?.value).toBe(0)
})

test("the goal is on the scale of the first indicator", () => {
  const curves: Partial<Record<HealthIndicator, Dot[]>> = {
    weight: [
      ["2026-12-14", 65],
      ["2026-12-24", 64],
    ],
    stress_level: [["2026-12-14", 5]],
  }
  const goals = (changes: Partial<HealthChart>) =>
    drawnOf(curves, changes).panels.map(({ goal }) => goal?.value)
  expect(goals({ goal: 62 })).toEqual([62, undefined])
  expect(goals({ goal: 62, unit: "percent" })).toEqual([undefined])
  // Its scale makes room for it.
  expect(ticksOf(drawnOf(curves, { goal: 62 }))[0][0]).toBeLessThanOrEqual(62)
})

test("a bar of 0 is an answer, and a missing one is nothing", () => {
  const { panels } = drawnOf(
    {
      stress_level: [
        ["2026-12-14", 5],
        ["2026-12-21", 4],
      ],
      pain_level: [["2026-12-14", 0]],
    },
    { form: "bar" },
    { by: "week" }
  )
  const [first, second] = panels[0].bars
  expect(first[0]).toMatchObject({ top: 50, height: 50 })
  expect(first[1]).toMatchObject({ height: 0, isZero: true })
  expect(second[1]).not.toHaveProperty("isZero")
})

test("the bars of a weight stand on 0, as every bar", () => {
  const { panels } = drawnOf(
    { weight: [["2026-12-14", 64]] },
    { form: "bar" },
    { by: "week" }
  )
  expect(panels[0].ticks[0].value).toBe(0)
})
