import { afterAll, beforeAll, describe, expect, test } from "vitest"

import {
  drawnHealth,
  healthChartName,
  healthChartNote,
  healthChartText,
  healthEmptyReason,
  healthPanels,
  healthPointText,
  healthRowName,
  healthSettingsOf,
  healthStepName,
  healthTickText,
  healthValueText,
  lastText,
  nameOfIndicators,
  panelName,
  type HealthChart,
  type HealthChartData,
  type HealthCurve,
  type HealthIndicator,
  type HealthPoint,
} from "./health-chart"
import i18n from "./i18n"

type Dot = [day: string, value: number, change?: number | null]

const curve = (
  indicator: HealthIndicator,
  dots: Dot[] = [],
  entry_period: HealthPoint["entry_period"] = "day"
): HealthCurve => ({
  indicator,
  points: dots.map(([day, value, change = 0]) => ({
    day,
    value,
    change,
    entry_period,
  })),
  average: null,
  lowest: null,
  highest: null,
})

const data = (changes: Partial<HealthChartData> = {}): HealthChartData => ({
  period: "12w",
  starts_on: "2026-10-05",
  ends_on: "2026-12-24",
  by: "entry",
  has_history: true,
  curves: [curve("weight", [["2026-12-23", 64.2]])],
  ...changes,
})

const chart = (changes: Partial<HealthChart> = {}): HealthChart => ({
  id: "chart",
  name: null,
  indicators: ["weight"],
  form: "line",
  by: null,
  unit: "real",
  period: null,
  goal: null,
  points: true,
  trend: false,
  zero: false,
  colors: {},
  data: data(),
  ...changes,
})

/** With what its curves have: a point each. */
const of = (...indicators: HealthIndicator[]) =>
  indicators.map((name) => curve(name, [["2026-12-23", 5]]))

const withoutHardSpaces = (text?: string) => text?.replace(/\u00a0/g, " ")

const SCORES = [
  "sleep_quality",
  "digestion_quality",
  "stress_level",
  "pain_level",
  "fatigue_level",
] satisfies HealthIndicator[]

describe("in French", () => {
  beforeAll(() => i18n.changeLanguage("fr"))

  test.each<[HealthIndicator[], string]>([
    [["weight"], "Poids"],
    [["digestion_quality"], "Qualité de la digestion"],
    [["weight", "sleep_duration"], "Poids et durée du sommeil"],
    [["stress_level", "fatigue_level"], "Stress et fatigue"],
    [["weight", "stress_level", "pain_level"], "Poids, stress et douleur"],
    [SCORES, "Qualité du sommeil, digestion et 3 autres"],
  ])("a chart of %j has a name of its own", (indicators, name) => {
    expect(nameOfIndicators(indicators, i18n)).toBe(name)
    expect(healthChartName(chart({ indicators }), i18n)).toBe(name)
  })

  test("the name that its owner gave wins, unless it is empty", () => {
    expect(healthChartName(chart({ name: "Objectif été" }), i18n)).toBe(
      "Objectif été"
    )
    expect(healthChartName(chart({ name: " " }), i18n)).toBe("Poids")
  })

  test.each<[string, Partial<HealthChart>, Partial<HealthChartData>, string]>([
    ["says the unit of the only one", {}, {}, "En kg, à chaque fiche"],
    [
      "says what is under a name that says nothing of it",
      { name: "Objectif été" },
      { by: "week" },
      "Poids, en kg, moyenne par semaine",
    ],
    [
      "has no unit for a time, which has its own",
      { indicators: ["sleep_duration"] },
      { by: "month", curves: of("sleep_duration") },
      "Moyenne par mois",
    ],
    [
      "says what a note is out of",
      { indicators: ["pain_level"], period: "1y" },
      { curves: of("pain_level") },
      "Note sur 10, à chaque fiche, 1 an",
    ],
    [
      "says it once for several notes",
      { indicators: ["stress_level", "pain_level"], name: "Tensions" },
      { curves: of("stress_level", "pain_level") },
      "Notes sur 10, à chaque fiche",
    ],
    [
      "leaves two units to their scales",
      { indicators: ["weight", "pain_level"] },
      { by: "week", curves: of("weight", "pain_level") },
      "Moyenne par semaine",
    ],
    [
      "only says the units that are drawn",
      { indicators: ["weight", "pain_level"] },
      { curves: [curve("weight"), ...of("pain_level")] },
      "Notes sur 10, à chaque fiche",
    ],
    [
      "has no unit for the changes",
      { indicators: ["weight", "pain_level"], unit: "percent" },
      { by: "week", curves: of("weight", "pain_level") },
      "Évolution en %, moyenne par semaine",
    ],
  ])("the text of a chart %s", (_, settings, drawn, text) => {
    const shown = chart(settings)
    expect(withoutHardSpaces(healthChartText(shown, data(drawn), i18n))).toBe(
      text
    )
  })

  test.each<[HealthIndicator[], string]>([
    [["weight"], "Poids, en kg"],
    [["sleep_duration"], "Durée du sommeil"],
    [["pain_level"], "Douleur, sur 10"],
    [["stress_level", "pain_level"], "Notes sur 10"],
  ])("the scale of %j says its unit", (indicators, name) => {
    expect(panelName(indicators, i18n)).toBe(name)
  })

  test("a typed weight keeps its decimals, and an average has one", () => {
    const text = (value: number, precision: "typed" | "average") =>
      withoutHardSpaces(healthValueText(value, "weight", precision, i18n))
    expect(text(64.25, "typed")).toBe("64,25 kg")
    expect(text(64.2571428, "average")).toBe("64,3 kg")
    expect(text(65.0000001, "average")).toBe("65 kg")
  })

  test("a time is a clock, and a note a number", () => {
    const text = (value: number, indicator: HealthIndicator) =>
      withoutHardSpaces(healthValueText(value, indicator, "average", i18n))
    expect(text(440, "sleep_duration")).toBe("7 h 20")
    expect(text(419.7, "sleep_duration")).toBe("7 h")
    expect(text(6.4286, "stress_level")).toBe("6,4")
    expect(text(0, "pain_level")).toBe("0")
  })

  test.each<[HealthIndicator, Dot[], string | undefined, string | undefined]>([
    [
      "weight",
      [
        ["1", 65.8],
        ["2", 64.2],
      ],
      "64,2 kg",
      "−1,6",
    ],
    [
      "weight",
      [
        ["1", 64],
        ["2", 64.25],
      ],
      "64,25 kg",
      "+0,25",
    ],
    [
      "sleep_duration",
      [
        ["1", 415],
        ["2", 440],
      ],
      "7 h 20",
      "+25 min",
    ],
    [
      "sleep_duration",
      [
        ["1", 500],
        ["2", 435],
      ],
      "7 h 15",
      "−1 h 05",
    ],
    [
      "stress_level",
      [
        ["1", 5],
        ["2", 3],
      ],
      "3",
      "−2",
    ],
    [
      "stress_level",
      [
        ["1", 5],
        ["2", 5],
      ],
      "5",
      undefined,
    ],
    ["pain_level", [["1", 0]], "0", undefined],
    ["weight", [], undefined, undefined],
  ])("the legend says where %s is now: %j", (indicator, dots, value, gain) => {
    const last = lastText(curve(indicator, dots), "real", "typed", i18n)
    expect(withoutHardSpaces(last.value)).toBe(value)
    expect(withoutHardSpaces(last.gain)).toBe(gain)
  })

  test("the legend of the changes says the last one", () => {
    const of = (change: number | null) =>
      lastText(curve("weight", [["1", 64, change]]), "percent", "typed", i18n)
    expect(withoutHardSpaces(of(-2.4).value)).toBe("-2 %")
    expect(of(null)).toEqual({})
  })

  test("a point says its answer, and what it is out of", () => {
    const text = (
      point: Pick<HealthPoint, "value" | "change">,
      indicator: HealthIndicator,
      unit: "real" | "percent"
    ) =>
      withoutHardSpaces(healthPointText(point, indicator, unit, "typed", i18n))
    expect(text({ value: 6, change: 20 }, "pain_level", "real")).toBe(
      "6 sur 10"
    )
    expect(text({ value: 6, change: 20 }, "pain_level", "percent")).toBe(
      "+20 % (6 sur 10)"
    )
    // A pain of 0 is an answer, but no change can start from it.
    expect(text({ value: 0, change: null }, "pain_level", "real")).toBe(
      "0 sur 10"
    )
    expect(
      text({ value: 0, change: null }, "pain_level", "percent")
    ).toBeUndefined()
  })

  test("a day, a whole week and an average have their own names", () => {
    const names = (day: string, changes: Partial<HealthChartData>) => {
      const all = data(changes)
      return [
        healthStepName(day, all, i18n),
        healthRowName(day, all, i18n),
      ].map(withoutHardSpaces)
    }
    expect(names("2026-12-23", {})).toEqual([
      "Mercredi 23 décembre",
      "mer. 23 déc.",
    ])
    const week = curve("weight", [["2026-12-07", 64.6]], "week")
    expect(names("2026-12-07", { curves: [week] })).toEqual([
      "Semaine du 7 déc.",
      "Semaine du 7 déc.",
    ])
    // This Monday has its own entry too.
    const both = [week, curve("stress_level", [["2026-12-07", 4]])]
    expect(names("2026-12-07", { curves: both })[0]).toBe("Lundi 7 décembre")
    expect(names("2026-12-21", { by: "week" })[0]).toBe(
      "Semaine du 21 déc., en cours"
    )
    expect(names("2026-12-01", { by: "month" })).toEqual([
      "Décembre 2026",
      "Décembre 2026",
    ])
  })
})

describe("in English", () => {
  beforeAll(() => i18n.changeLanguage("en"))
  afterAll(() => i18n.changeLanguage("fr"))

  test("a chart has its words too", () => {
    const shown = chart({ indicators: ["weight", "stress_level"] })
    expect(healthChartName(shown, i18n)).toBe("Weight and stress")
    expect(withoutHardSpaces(healthChartText(chart(), data(), i18n))).toBe(
      "In kg, at each entry"
    )
  })

  test("a time stays short beside its scale", () => {
    const tick = (minutes: number) =>
      withoutHardSpaces(healthTickText(minutes, "sleep_duration", "real", i18n))
    expect([0, 30, 60, 390, 425, 480].map(tick)).toEqual([
      "0 min",
      "30 min",
      "1 h",
      "6 h 30",
      "7 h 05",
      "8 h",
    ])
  })
})

describe("the scales", () => {
  test("one for each unit, in the order of the form", () => {
    expect(
      healthPanels(
        of("weight", "sleep_duration", "sleep_quality", "pain_level"),
        "real"
      )
    ).toEqual([["weight"], ["sleep_duration"], ["sleep_quality", "pain_level"]])
  })

  test("a single one for the changes, which have the same unit", () => {
    expect(healthPanels(of("weight", "pain_level"), "percent")).toEqual([
      ["weight", "pain_level"],
    ])
  })

  test("none for what was never answered, unless there is nothing else", () => {
    expect(
      healthPanels([curve("weight"), ...of("pain_level")], "real")
    ).toEqual([["pain_level"]])
    expect(healthPanels([curve("weight")], "real")).toEqual([["weight"]])
  })
})

test("a scale has its unit in its name, but for a time and a change", () => {
  const tick = (...of: [number, HealthIndicator, HealthChart["unit"]]) =>
    withoutHardSpaces(healthTickText(...of, i18n))
  expect(tick(62.5, "weight", "real")).toBe("62,5")
  expect(tick(4, "pain_level", "real")).toBe("4")
  expect(tick(450, "sleep_duration", "real")).toBe("7 h 30")
  expect(tick(5, "sleep_duration", "percent")).toBe("+5 %")
})

test("says why there is nothing to draw", () => {
  const curves = [curve("weight"), curve("pain_level")]
  expect(healthEmptyReason({ has_history: true, curves })).toBe(
    "chart.nothingInPeriod"
  )
  expect(healthEmptyReason({ has_history: false, curves })).toBe(
    "healthChart.nothingYet"
  )
  expect(
    healthEmptyReason({
      has_history: true,
      curves: [curves[0], ...of("pain_level")],
    })
  ).toBeUndefined()
})

test("says which way a note is good, only when they are opposite", () => {
  const two: Dot[] = [
    ["2026-12-22", 5],
    ["2026-12-23", 6],
  ]
  const note = (...names: HealthIndicator[]) =>
    healthChartNote({ curves: names.map((name) => curve(name, two)) }, "line")
  expect(note("sleep_quality", "stress_level")).toBe("healthChart.mixedScores")
  expect(note("sleep_quality", "digestion_quality")).toBeUndefined()
  expect(note("weight", "sleep_duration", "pain_level")).toBeUndefined()
  // Nothing of the sleep is drawn.
  expect(
    healthChartNote(
      { curves: [curve("sleep_quality"), curve("stress_level", two)] },
      "line"
    )
  ).toBeUndefined()
})

test("says that a curve needs two points, and a bar does not", () => {
  const curves = of("weight", "pain_level")
  expect(healthChartNote({ curves }, "line")).toBe("healthChart.onePoint")
  expect(healthChartNote({ curves }, "bar")).toBeUndefined()
})

test("a curve keeps its colour and its mark", () => {
  const drawn = drawnHealth(of("weight", "pain_level", "fatigue_level"), {
    pain_level: 1,
  })
  expect(drawn.map(({ color, mark }) => [color, mark])).toEqual([
    [2, 1],
    [1, 2],
    [3, 3],
  ])
})

test("the settings are what the API takes", () => {
  expect(healthSettingsOf(chart({ name: "Mon poids" }))).not.toHaveProperty(
    "name"
  )
})
