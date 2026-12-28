import { describe, expect, test } from "vitest"

import type { ChartData, Color, Indicator, Point } from "./chart"
import { axisOf, draw, scaleOf, stopAt, type DrawnCurve } from "./chart-drawing"

type Dot = [day: string, value: number, change?: number]

/** One curve, with one list of points for each indicator. */
const drawn = (
  color: Color,
  indicators: Indicator[],
  ...series: Dot[][]
): DrawnCurve => ({
  color,
  mark: color,
  curve: {
    key: `curve ${color}`,
    muscle: null,
    exercise: null,
    method: null,
    has_other_methods: false,
    workout: null,
    series: indicators.map((indicator, index) => ({
      indicator,
      points: series[index].map(
        ([day, value, change = null as never]): Point => ({
          day,
          value,
          change,
          weight_kg: null,
          reps: null,
        })
      ),
    })),
  },
})

/** Ten days: a place is easy to compute. */
const TIME = {
  starts_on: "2026-12-14",
  ends_on: "2026-12-24",
  form: "line",
  by: "session",
} satisfies Partial<ChartData>
const WEIGHT = {
  indicators: ["heaviest_weight" as const],
  unit: "real" as const,
}

describe("the scale", () => {
  const real = {
    unit: "kilograms" as const,
    hasZero: false,
    canBeUnder: false,
    most: 4,
  }
  const whole = { ...real, unit: "sets" as const }
  const share = { ...real, unit: "percent" as const }
  const change = { ...share, hasZero: true, canBeUnder: true }

  test.each([
    ["has round steps", [42.5, 65], real, [40, 50, 60, 70]],
    [
      "is closer when the figures are",
      [75, 85],
      real,
      [75, 77.5, 80, 82.5, 85],
    ],
    [
      "is the same with less room",
      [75, 85],
      { ...real, most: 2 },
      [75, 80, 85],
    ],
    [
      "starts from 0",
      [40, 62.5],
      { ...real, hasZero: true },
      [0, 20, 40, 60, 80],
    ],
    ["has no half set", [2, 5], whole, [2, 3, 4, 5]],
    ["goes under 0 for a change", [-3, 16], change, [-5, 0, 5, 10, 15, 20]],
    // Without it, one more kilo would look like a cliff.
    [
      "leaves some room around the same weight",
      [100, 100],
      real,
      [96, 98, 100, 102, 104],
    ],
    ["leaves one set around the same one", [4, 4], whole, [3, 4, 5]],
    ["does not go under 0 for this", [0, 0], whole, [0, 1]],
    ["is there without a point", [], real, [0, 0.25, 0.5, 0.75, 1]],
    ["is there without a change", [0, 0], change, [0, 1]],
    ["has no half percent", [60, 69], share, [60, 65, 70]],
    ["has none for a change either", [0, 9], change, [0, 5, 10]],
    ["has two decimals at most", [2, 2.1], real, [2, 2.05, 2.1]],
  ])("%s: %j", (_, values, settings, ticks) => {
    expect(scaleOf(values, settings)).toEqual(ticks)
  })

  test.each([
    [0.1, 0.3],
    [1, 7],
    [3, 997],
    [1200, 48_000],
    [0, 1e6],
  ])("holds everything between %d and %d, in a few steps", (low, high) => {
    for (const most of [2, 4]) {
      const ticks = scaleOf([low, high], { ...real, most })
      expect(ticks[0]).toBeLessThanOrEqual(low)
      expect(ticks.at(-1)).toBeGreaterThanOrEqual(high)
      expect(ticks.length).toBeLessThanOrEqual(most + 2)
    }
  })
})

describe("the points", () => {
  const curves = [
    drawn(
      1,
      ["heaviest_weight"],
      [
        ["2026-12-14", 40],
        ["2026-12-19", 50],
        ["2026-12-24", 60],
      ]
    ),
  ]

  test("follow the calendar, a little inside the edges", () => {
    const { panels, stops } = draw(TIME, WEIGHT, curves, 4)
    expect(stops.map(({ x }) => x)).toEqual([2, 50, 98])
    expect(panels[0].ticks.map(({ value, y }) => [value, y])).toEqual([
      [40, 100],
      [45, 75],
      [50, 50],
      [55, 25],
      [60, 0],
    ])
    expect(panels[0].lines).toEqual([
      { key: "curve 1", color: 1, path: "M2 100L50 50L98 0" },
    ])
    expect(panels[0].marks[0].marks).toMatchObject([
      { x: 2, y: 100, isShown: true, isFaint: false },
      { x: 50, y: 50, isShown: true },
      { x: 98, y: 0, isShown: true },
    ])
  })

  test("are reached from halfway", () => {
    const { stops } = draw(TIME, WEIGHT, curves, 4)
    const dayAt = (x: number) => stopAt(stops, x)?.day
    expect(dayAt(0)).toBe("2026-12-14")
    expect(dayAt(25)).toBe("2026-12-14")
    expect(dayAt(27)).toBe("2026-12-19")
    expect(dayAt(75)).toBe("2026-12-24")
    expect(dayAt(100)).toBe("2026-12-24")
    expect(stopAt([], 50)).toBeUndefined()
  })

  test("have no line when there is one", () => {
    const alone = [drawn(1, ["heaviest_weight"], [["2026-12-19", 50]])]
    const [panel] = draw(TIME, WEIGHT, alone, 4).panels
    expect(panel.lines).toEqual([])
    expect(panel.marks[0].marks).toHaveLength(1)
  })

  test("only show the last mark when nobody wants the others, or when there are too many", () => {
    const shown = (curves: DrawnCurve[], points?: boolean) =>
      draw(
        { ...TIME, starts_on: "2026-10-01" },
        { ...WEIGHT, points },
        curves,
        4
      ).panels[0].marks[0].marks.map(({ isShown }) => isShown)
    expect(shown(curves, false)).toEqual([false, false, true])

    const days = Array.from({ length: 30 }, (_, index): Dot => [
      `2026-11-${`${index + 1}`.padStart(2, "0")}`,
      50 + index,
    ])
    expect(shown([drawn(1, ["heaviest_weight"], days)])).toEqual([
      ...days.slice(1).map(() => false),
      true,
    ])
  })

  test("of a trend even out with the ones beside them, and stay where they are", () => {
    const { lines, marks } = draw(TIME, { ...WEIGHT, trend: true }, curves, 4)
      .panels[0]
    // 45, 50 and 55.
    expect(lines[0].path).toBe("M2 75L50 50L98 25")
    expect(marks[0].marks.map(({ y }) => y)).toEqual([100, 50, 0])
    expect(marks[0].marks.every(({ isFaint }) => isFaint)).toBe(true)
  })

  test("of a change start from 0, and those without one are not there", () => {
    const changes = [
      drawn(
        1,
        ["heaviest_weight"],
        [
          ["2026-12-14", 40, 0],
          ["2026-12-19", 38, -5],
          ["2026-12-24", 44, 10],
        ]
      ),
      drawn(2, ["heaviest_weight"], [["2026-12-14", 0]]),
    ]
    const [panel] = draw(
      TIME,
      { ...WEIGHT, unit: "percent", goal: 65 },
      changes,
      4
    ).panels
    expect(panel).toMatchObject({ unit: "percent", isChange: true })
    // It is in kilos.
    expect(panel.goal).toBeUndefined()
    expect(panel.ticks.map(({ value }) => value)).toEqual([-5, 0, 5, 10])
    expect(panel.ticks.map(({ isBase }) => isBase)).toEqual([
      false,
      true,
      false,
      false,
    ])
    expect(panel.marks[1].marks).toEqual([])
  })
})

test("the goal is on the scale, even far away, and only for the first indicator", () => {
  const indicators = ["heaviest_weight", "intensity"] satisfies Indicator[]
  const curves = [
    drawn(1, indicators, [["2026-12-14", 40]], [["2026-12-14", 70]]),
  ]
  const { panels } = draw(
    TIME,
    { indicators, unit: "real", goal: 80 },
    curves,
    4
  )
  expect(panels.map(({ unit, isChange }) => [unit, isChange])).toEqual([
    ["kilograms", false],
    ["percent", false],
  ])
  expect(panels[0].goal).toEqual({ value: 80, y: 0 })
  expect(panels[1].goal).toBeUndefined()
})

describe("the bars", () => {
  const bars = { ...TIME, starts_on: "2026-12-07", form: "bar" } as const
  const often = { indicators: ["workouts" as const], unit: "real" as const }
  const curves = [
    drawn(
      1,
      ["workouts"],
      [
        ["2026-12-07", 4],
        ["2026-12-21", 1],
      ]
    ),
  ]

  test("have a place for each week, even without a workout", () => {
    const { panels, stops } = draw({ ...bars, by: "week" }, often, curves, 4)
    expect(stops.map(({ day }) => day)).toEqual([
      "2026-12-07",
      "2026-12-14",
      "2026-12-21",
    ])
    expect(stops[1].x).toBeCloseTo(50)
    // Only the week that has just started.
    expect(stops.map(({ isOpen }) => isOpen)).toEqual([false, false, true])
    expect(panels[0].lines).toEqual([])
    expect(panels[0].bars.map(([{ top, height }]) => [top, height])).toEqual([
      [0, 100],
      [100, 0],
      [75, 25],
    ])
  })

  test("only have the days of the workouts, one by one", () => {
    const { stops } = draw(bars, often, curves, 4)
    expect(stops.map(({ x, isOpen }) => [x, isOpen])).toEqual([
      [25, false],
      [75, false],
    ])
  })

  test("go under 0 for a loss", () => {
    const changes = [
      drawn(
        1,
        ["heaviest_weight"],
        [
          ["2026-12-07", 50, 0],
          ["2026-12-14", 45, -10],
          ["2026-12-21", 55, 10],
        ]
      ),
    ]
    const [panel] = draw(
      { ...bars, by: "week" },
      { ...WEIGHT, unit: "percent" },
      changes,
      4
    ).panels
    expect(
      panel.bars.map(([{ top, height, isUnder }]) => [top, height, isUnder])
    ).toEqual([
      [50, 0, false],
      [50, 50, true],
      [0, 50, false],
    ])
  })
})

test("without any change, the points are still there", () => {
  const flat = [
    drawn(
      1,
      ["heaviest_weight"],
      [
        ["2026-12-14", 60, 0],
        ["2026-12-24", 60, 0],
      ]
    ),
  ]
  const changes = { ...WEIGHT, unit: "percent" as const }
  const [line] = draw(TIME, changes, flat, 4).panels
  expect(line.lines[0].path).toBe("M2 100L98 100")
  const [bars] = draw({ ...TIME, form: "bar" }, changes, flat, 4).panels
  expect(bars.bars.flat()).toMatchObject([
    { top: 100, height: 0 },
    { top: 100, height: 0 },
  ])
})

describe("the days under a chart", () => {
  const axis = (changes: Partial<typeof TIME> & { starts_on: string }) =>
    axisOf({ ...TIME, ...changes }, [])

  test.each([
    ["2026-11-27", 4, "day"],
    ["2026-10-01", 6, "day"],
    ["2026-06-25", 6, "month"],
    ["2025-12-25", 6, "month"],
    ["2023-12-25", 6, "year"],
  ])("from %s, there are %i of them, by %s", (starts_on, count, as) => {
    const days = axis({ starts_on })
    expect(days).toHaveLength(count)
    expect(new Set(days.map((day) => day.as))).toEqual(new Set([as]))
    for (const { x } of days) {
      expect(x).toBeGreaterThanOrEqual(2)
      expect(x).toBeLessThan(98)
    }
  })

  test.each([
    ["2026-01-01", 12, "month"],
    ["2025-12-01", 13, "year"],
  ])("of the bars of the months since %s", (starts_on, count, as) => {
    const time = { ...TIME, starts_on, form: "bar", by: "month" } as const
    const { stops } = draw(
      time,
      { indicators: ["workouts"], unit: "real" },
      [],
      4
    )
    expect(stops).toHaveLength(count)
    const names = axisOf(time, stops).map((day) => day.as)
    expect(new Set(names)).toEqual(new Set([as]))
  })

  test("start with the first month that is whole", () => {
    const [first] = axis({ starts_on: "2026-06-25" })
    expect(first.day).toBe("2026-07-01")
    expect(axis({ starts_on: "2026-07-01" })[0].day).toBe("2026-07-01")
  })

  test("are the ones of the bars, and the last one is always there", () => {
    const time = {
      ...TIME,
      starts_on: "2026-10-05",
      form: "bar",
      by: "week",
    } as const
    const { stops } = draw(
      time,
      { indicators: ["workouts"], unit: "real" },
      [],
      4
    )
    const days = axisOf(time, stops)
    expect(stops).toHaveLength(12)
    expect(days.map(({ day }) => day.slice(5))).toEqual([
      "10-12",
      "10-26",
      "11-09",
      "11-23",
      "12-07",
      "12-21",
    ])
  })
})
