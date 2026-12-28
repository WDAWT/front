import { beforeAll, describe, expect, test } from "vitest"

import {
  chartName,
  chartNote,
  chartText,
  colorsOf,
  curveName,
  emptyReason,
  gainText,
  nameOfSettings,
  nextStep,
  pointText,
  settingsOf,
  stepName,
  usualText,
  valueText,
  weekName,
  withNames,
  type Chart,
  type ChartData,
  type Curve,
  type Point,
} from "./chart"
import i18n from "./i18n"

const BENCH = {
  id: "bench",
  name: "Développé couché",
  muscle: "chest",
} as const
const SQUAT = { id: "squat", name: "Squat", muscle: "quads" } as const
const CURL = { id: "curl", name: "Curl", muscle: "biceps" } as const

const chart = (changes: Partial<Chart> = {}): Chart => ({
  id: "chart",
  name: null,
  exercises: [BENCH],
  muscles: [],
  methods: [],
  workouts: [],
  indicators: ["heaviest_weight"],
  split: null,
  form: null,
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

const data = (changes: Partial<ChartData> = {}): ChartData => ({
  period: "12w",
  starts_on: "2026-10-01",
  ends_on: "2026-12-24",
  split: "method",
  form: "line",
  by: "session",
  splits: [],
  forms: [],
  methods: [],
  workouts: [],
  needs_choice: false,
  has_history: true,
  exercises_without_muscle: [],
  curves: [],
  hidden_curves: 0,
  week: null,
  ...changes,
})

const point = (
  day: string,
  value: number,
  reps: number | null = null
): Point => ({ day, value, change: null, weight_kg: null, reps })

const curve = (changes: Partial<Curve> = {}, ...points: Point[]): Curve => ({
  key: "bench:top_set",
  muscle: null,
  exercise: BENCH,
  method: "top_set",
  has_other_methods: false,
  workout: null,
  series: [{ indicator: "heaviest_weight", points }],
  ...changes,
})

/** Without the spaces that never break. */
const plain = (text: string | undefined) =>
  text?.replace(/[\u00a0\u202f]/g, " ")

beforeAll(async () => void (await i18n.changeLanguage("fr")))

describe("its name", () => {
  test("is the one that its owner gave", () => {
    expect(chartName(chart({ name: " Mes pecs " }), "line", i18n)).toBe(
      "Mes pecs"
    )
  })

  test.each<[Partial<Chart>, ChartData["form"], string]>([
    [{}, "line", "Développé couché : charge la plus lourde"],
    [{ name: "  " }, "line", "Développé couché : charge la plus lourde"],
    [
      { exercises: [BENCH, SQUAT], indicators: ["estimated_strength"] },
      "line",
      "Développé couché et Squat : force estimée",
    ],
    [
      { exercises: [BENCH, SQUAT, CURL], indicators: ["total_reps"] },
      "line",
      "3 exercices : répétitions au total",
    ],
    [
      {
        exercises: [],
        muscles: ["chest"],
        indicators: ["volume", "intensity"],
      },
      "line",
      "Pectoraux : volume et intensité",
    ],
    [
      {
        exercises: [],
        muscles: ["chest", "back", "biceps"],
        indicators: ["volume"],
      },
      "line",
      "3 muscles : volume",
    ],
    [
      { exercises: [BENCH, SQUAT], muscles: ["back"], indicators: ["volume"] },
      "bar",
      "Dos, Développé couché et 1 autre : volume",
    ],
    [{ exercises: [], indicators: ["workouts"] }, "bar", "Séances validées"],
    [{ exercises: [], indicators: ["volume"] }, "week", "Volume de la semaine"],
  ])("comes from its settings: %j, %s", (changes, form, name) => {
    expect(plain(nameOfSettings(chart(changes), form, i18n))).toBe(name)
  })
})

describe("two exercises with the same name", () => {
  const [back, biceps] = (["back", "biceps"] as const).map((muscle) => ({
    id: muscle,
    name: "Tirage",
    muscle,
  }))
  const curveOf = (exercise: Curve["exercise"]) =>
    curve({ key: exercise!.id, exercise, method: null })
  const of = (exercises: Chart["exercises"], ...curves: Curve[]) =>
    chart({ exercises, data: data({ curves }) })
  const namesOf = (...charts: Chart[]) =>
    withNames(charts, i18n).map((shown) => [
      plain(chartName(shown, "line", i18n)),
      ...shown.data.curves.map((curve) =>
        curveName(curve, shown, shown.data, i18n)
      ),
    ])

  test("have their muscle, in one chart or in several", () => {
    const both = of([back, biceps], curveOf(back), curveOf(biceps))
    expect(namesOf(both)).toEqual([
      [
        "Tirage (Dos) et Tirage (Biceps) : charge la plus lourde",
        "Tirage (Dos)",
        "Tirage (Biceps)",
      ],
    ])
    expect(
      namesOf(of([back], curveOf(back)), of([biceps]), of([SQUAT]))
    ).toEqual([
      ["Tirage (Dos) : charge la plus lourde", "Tirage (Dos)"],
      ["Tirage (Biceps) : charge la plus lourde"],
      ["Squat : charge la plus lourde"],
    ])
  })

  test("have it when only one of them has something to draw", () => {
    expect(namesOf(of([back, biceps], curveOf(biceps)))[0][1]).toBe(
      "Tirage (Biceps)"
    )
    // The chart of a muscle only has its curves.
    expect(
      namesOf(of([], curveOf(back)), of([biceps])).map(([name]) => name)
    ).toEqual([
      "Charge la plus lourde",
      "Tirage (Biceps) : charge la plus lourde",
    ])
    expect(namesOf(of([], curveOf(back)), of([biceps]))[0][1]).toBe(
      "Tirage (Dos)"
    )
  })

  test("have nothing more when one of them is alone", () => {
    expect(namesOf(of([back], curveOf(back)))).toEqual([
      ["Tirage : charge la plus lourde", "Tirage"],
    ])
  })
})

describe("the text under its name", () => {
  test.each<[Partial<Chart>, Partial<ChartData>, string]>([
    [{}, {}, "Charge la plus lourde, par séance"],
    [
      {
        exercises: [BENCH, SQUAT],
        indicators: ["estimated_strength"],
        unit: "percent",
      },
      { split: "exercise", by: "week" },
      "Force estimée, évolution en %, par semaine",
    ],
    // Above each scale, there is a name.
    [
      { indicators: ["heaviest_weight", "best_set_reps"] },
      { by: "month" },
      "Par mois",
    ],
    [
      { indicators: ["volume"], workouts: ["Push"], period: "6m" },
      { split: "all", by: "week" },
      "Volume en séries, Push, par semaine, 6 mois",
    ],
    [
      { methods: ["top_set"] },
      { form: "week", split: "muscle" },
      "Séries par muscle, top set",
    ],
  ])("%j, %j: « %s »", (changes, drawn, text) => {
    expect(plain(chartText(chart(changes), data(drawn), i18n))).toBe(text)
  })

  test("says the only method that several exercises share", () => {
    const curves = [curve(), curve({ key: "squat:top_set", exercise: SQUAT })]
    const both = chart({ exercises: [BENCH, SQUAT] })
    expect(chartText(both, data({ curves }), i18n)).toBe(
      "Charge la plus lourde, top set, par séance"
    )
  })
})

describe("the name of a curve", () => {
  const classic = curve({ key: "bench:classic", method: "classic" })
  const squat = curve({ key: "squat:top_set", exercise: SQUAT })
  const nameOf = (
    index: number,
    curves: Curve[],
    changes: Partial<Chart> = {},
    drawn: Partial<ChartData> = {}
  ) =>
    curveName(curves[index], chart(changes), data({ curves, ...drawn }), i18n)

  test("is its method, when there is one exercise", () => {
    expect(nameOf(0, [curve(), classic])).toBe("Top set")
    expect(nameOf(1, [curve(), classic])).toBe("Classique")
  })

  test("has the exercise too, when there are several", () => {
    const curves = [curve(), classic, squat]
    const both = { exercises: [BENCH, SQUAT] }
    expect(nameOf(0, curves, both)).toBe("Développé couché, top set")
    // It has only one.
    expect(nameOf(2, curves, both)).toBe("Squat")
  })

  test("says which method it follows, when the exercise has others", () => {
    const curves = [curve({ key: "bench", has_other_methods: true })]
    expect(nameOf(0, curves, {}, { split: "exercise" })).toBe(
      "Développé couché, top set"
    )
    expect(nameOf(0, [squat], {}, { split: "exercise" })).toBe("Squat")
  })

  test("is a muscle or a workout", () => {
    const none = { exercise: null, method: null }
    expect(nameOf(0, [curve({ ...none, muscle: "back" })])).toBe("Dos")
    expect(
      nameOf(0, [curve({ ...none, workout: "Push" })], {}, { split: "workout" })
    ).toBe("Push")
  })

  test("says everything that it brings together", () => {
    const all = [curve({ key: "all", exercise: null, method: null })]
    const drawn = { split: "all" } as const
    expect(nameOf(0, all, { exercises: [] }, drawn)).toBe("Toutes tes séances")
    expect(nameOf(0, all, { workouts: ["Push"] }, drawn)).toBe("Push")
    expect(
      nameOf(0, all, { exercises: [CURL], muscles: ["back"] }, drawn)
    ).toBe("Dos, curl")
  })
})

describe("a figure", () => {
  test.each([
    [62.5, "kilograms", "62,5 kg", "62.5 kg"],
    [62.55, "kilograms", "62,6 kg", "62.6 kg"],
    // The tenths of a ton say nothing.
    [1250.4, "kilograms", "1 250 kg", "1,250 kg"],
    [66.4, "percent", "66 %", "66%"],
    [12, "reps", "12 rép.", "12 reps"],
    [1, "sets", "1 série", "1 set"],
    [4, "sets", "4 séries", "4 sets"],
    [1, "workouts", "1 séance", "1 workout"],
  ] as const)(
    "%d %s is « %s » or “%s”",
    async (value, unit, french, english) => {
      expect(plain(valueText(value, unit, i18n))).toBe(french)
      await i18n.changeLanguage("en")
      expect(plain(valueText(value, unit, i18n))?.replace(" %", "%")).toBe(
        english
      )
      await i18n.changeLanguage("fr")
    }
  )

  test("of a point has its set", () => {
    const heavy = point("2026-12-17", 62.5, 4)
    expect(plain(pointText(heavy, "heaviest_weight", false, i18n))).toBe(
      "62,5 kg × 4"
    )
    expect(plain(pointText(heavy, "estimated_strength", false, i18n))).toBe(
      "62,5 kg"
    )
    // It is the one that was typed.
    const light = point("2026-12-17", 22.25, 8)
    expect(plain(pointText(light, "heaviest_weight", false, i18n))).toBe(
      "22,25 kg × 8"
    )
    expect(
      plain(pointText(point("2026-12-17", 66), "intensity", false, i18n))
    ).toBe("66 %")
  })

  test("of a change has the weight behind it, and its sign", () => {
    const up = { ...point("2026-12-17", 62.5, 4), change: 8.33 }
    const down = { ...point("2026-12-17", 12), change: -4.2 }
    const same = { ...point("2026-12-17", 12), change: 0 }
    const text = (point: Point) =>
      plain(pointText(point, "estimated_strength", true, i18n))
    expect(text(up)).toBe("+8 % (62,5 kg)")
    expect(text(down)).toMatch(/^[-−]4 %$/)
    expect(text(same)).toBe("0 %")
    // The weeks before the first set.
    expect(text({ ...same, change: null })).toBeUndefined()
  })

  test.each([
    [[52.5, 60, 62.5], "+10"],
    [[60, 57.5], "−2,5"],
    [[60, 65, 60], ""],
    [[60], ""],
    [[], ""],
  ])("from %j, the gain is « %s »", (values, gain) => {
    const points = values.map((value) => point("2026-12-17", value))
    expect(gainText(points, "heaviest_weight", i18n)).toBe(gain)
  })

  test("the gain has the decimals of the figure", () => {
    const points = [point("2026-12-14", 20), point("2026-12-17", 22.25)]
    expect(gainText(points, "heaviest_weight", i18n)).toBe("+2,25")
    expect(gainText(points, "estimated_strength", i18n)).toBe("+2,3")
  })
})

describe("a day", () => {
  test.each([
    ["2026-12-17", "session", "Jeudi 17 décembre"],
    ["2026-12-14", "week", "Semaine du 14 déc."],
    ["2026-12-21", "week", "Semaine du 21 déc., en cours"],
    ["2026-12-01", "month", "Décembre 2026"],
  ] as const)("%s, by %s, is « %s »", (day, by, name) => {
    expect(plain(stepName(day, { by, ends_on: "2026-12-24" }, i18n))).toBe(name)
  })

  test("of a week that ends today is over tomorrow", () => {
    const week = (ends_on: string) =>
      plain(stepName("2026-12-21", { by: "week", ends_on }, i18n))
    expect(week("2026-12-27")).toBe("Semaine du 21 déc., en cours")
    expect(week("2026-12-28")).toBe("Semaine du 21 déc.")
  })

  test.each([
    ["2026-12-21", "Cette semaine"],
    ["2026-12-14", "La semaine dernière"],
    ["2026-12-07", "Semaine du 7 déc."],
  ])("the week of %s is « %s »", (monday, name) => {
    expect(plain(weekName(monday, "2026-12-24", i18n))).toBe(name)
  })

  test.each([
    ["2026-12-21", "week", "2026-12-28"],
    ["2026-12-28", "week", "2027-01-04"],
    ["2026-12-01", "month", "2027-01-01"],
    ["2027-01-31", "month", "2027-02-01"],
    ["2026-12-31", "session", "2027-01-01"],
  ] as const)("after %s, by %s, comes %s", (day, by, next) => {
    expect(nextStep(day, by)).toBe(next)
  })

  test("the usual week has its period", () => {
    expect(plain(usualText("12w", i18n))).toBe("Ta moyenne sur 12 semaines")
    expect(usualText("all", i18n)).toBe("Ta moyenne depuis le début")
  })
})

test("the API gets the settings, without the name and the drawing", () => {
  const settings = settingsOf(chart({ name: "Mes pecs", goal: 65 }))
  expect(settings).toMatchObject({ exercise_ids: ["bench"], goal: 65 })
  for (const key of ["id", "name", "data", "exercises"]) {
    expect(settings).not.toHaveProperty(key)
  }
})

describe("the colours", () => {
  const keys = (...names: string[]) => names.map((key) => ({ key }))

  test("come in order", () => {
    expect(colorsOf(keys("a", "b", "c"), {})).toEqual([1, 2, 3])
  })

  test("that were chosen stay, and nobody else gets them", () => {
    expect(colorsOf(keys("a", "b", "c"), { b: 1 })).toEqual([2, 1, 3])
    expect(colorsOf(keys("a", "b"), { a: 2 })).toEqual([2, 1])
  })

  test("are never the same, even when two of them had it", () => {
    expect(colorsOf(keys("a", "b", "c"), { a: 1, b: 1, c: 2 })).toEqual([
      1, 3, 2,
    ])
  })

  test("of a curve that is not there are free", () => {
    expect(colorsOf(keys("a"), { gone: 1 })).toEqual([1])
  })
})

describe("without anything to draw", () => {
  const missing = [BENCH]
  test.each<[Partial<ChartData>, ReturnType<typeof emptyReason>]>([
    [{ needs_choice: true }, "chart.needsChoice"],
    [{ exercises_without_muscle: missing }, "chart.sayMuscles"],
    [{ has_history: true }, "chart.nothingInPeriod"],
    [{ has_history: false }, "chart.nothingYet"],
    // An exercise that is always done at bodyweight.
    [{ curves: [curve()] }, "chart.noWeight"],
    [{ curves: [curve({}, point("2026-12-17", 60))] }, undefined],
    [
      { curves: [curve({}, point("2026-12-17", 60))], needs_choice: true },
      undefined,
    ],
  ])("%j: %s", (changes, reason) => {
    expect(emptyReason(data(changes))).toBe(reason)
  })

  test("a week with a muscle is not, even without a set", () => {
    const reasonOf = (muscles: NonNullable<ChartData["week"]>["muscles"]) =>
      emptyReason(
        data({
          form: "week",
          week: { starts_on: "2026-12-21", has_earlier: true, muscles },
        })
      )
    expect(reasonOf([])).toBe("chart.nothingInPeriod")
    expect(
      reasonOf([{ muscle: "chest", sets: 0, usual_sets: 3, exercises: [] }])
    ).toBeUndefined()
  })
})

describe("what a chart does not show", () => {
  const twoDays = [point("2026-12-14", 3), point("2026-12-17", 4)]
  const volume = (...points: Point[]) =>
    curve({ series: [{ indicator: "volume", points }] })

  test.each<[string, Partial<ChartData>, string | undefined]>([
    ["nothing", { curves: [curve({}, ...twoDays)] }, undefined],
    [
      "an exercise without a muscle",
      { exercises_without_muscle: [CURL], hidden_curves: 2 },
      "Curl n'a pas encore de muscle : ses séries ne comptent pas ici.",
    ],
    [
      "other curves",
      { curves: [curve({}, ...twoDays)], hidden_curves: 2 },
      "2 autres courbes ne sont pas affichées : six au maximum.",
    ],
    [
      "what comes after the first point",
      { curves: [curve({}, twoDays[0])] },
      "Un seul point pour l'instant. La courbe commence à la prochaine séance.",
    ],
    [
      "the week that has just started",
      { curves: [volume(...twoDays)], by: "week" },
      "La semaine en cours rejoint la courbe une fois finie.",
    ],
    [
      "the month that has just started",
      { curves: [volume(...twoDays)], by: "month" },
      "Le mois en cours rejoint la courbe une fois fini.",
    ],
    // A bar has its own colour until its week is over.
    [
      "nothing",
      { curves: [volume(...twoDays)], by: "week", form: "bar" },
      undefined,
    ],
    ["nothing", { curves: [curve({}, ...twoDays)], by: "week" }, undefined],
    ["nothing", { form: "week", hidden_curves: 2 }, undefined],
  ])("%s: %j", (_, changes, text) => {
    expect(plain(chartNote(data(changes), i18n))).toBe(text)
  })
})
