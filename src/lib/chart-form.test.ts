import { describe, expect, test } from "vitest"

import { settingsOf, type Chart, type Curve, type Indicator } from "./chart"
import {
  BLANK,
  canHaveGoal,
  chartOf,
  choicesFor,
  fieldsOfChart,
  fieldsOfTemplate,
  goalError,
  MOST_EXERCISES,
  needsChoice,
  painted,
  questionOf,
  TEMPLATES,
  toggled,
  withChoice,
  withColors,
  withIndicator,
  withPicked,
  withoutChoice,
  withoutGone,
  type ChartFields,
} from "./chart-form"
import type { Exercise, Muscle } from "./exercise"
import i18n from "./i18n"

const exercise = (
  name: string,
  times_done: number,
  weight_kg: number | null,
  muscle: Muscle | null = null
): Exercise => ({
  id: name,
  name,
  muscle,
  workouts: [],
  times_done,
  last_done_on: null,
  best_set: { weight_kg, reps: 8 },
})

const BENCH = exercise("Développé couché", 30, 62.5, "chest")
const SQUAT = exercise("Squat", 20, 85, "quads")
const DEADLIFT = exercise("Soulevé de terre", 12, 100, "back")
const ROW = exercise("Rowing", 15, 50, "back")
const ONCE = exercise("Presse", 1, 180, "quads")
const PLANK = exercise("Gainage", 40, null, "abs")
const NEVER = { ...exercise("Dips", 0, null, "chest"), best_set: null }
const ALL = [ROW, NEVER, ONCE, SQUAT, PLANK, DEADLIFT, BENCH]

const fields = (changes: Partial<ChartFields> = {}): ChartFields => ({
  ...BLANK,
  ...changes,
})
const chosen = ({ id, name, muscle }: Exercise) => ({ id, name, muscle })
const curves = (...keys: string[]) =>
  keys.map((key): Pick<Curve, "key"> => ({ key }))

describe("a template", () => {
  const names = (template: (typeof TEMPLATES)[number]) =>
    fieldsOfTemplate(template, ALL).exercises.map(({ name }) => name)

  test("starts with the exercise that is done the most, with a weight", () => {
    expect(names("methods")).toEqual(["Développé couché"])
    // Then the heaviest ones, when they were done more than three times.
    expect(names("compare")).toEqual([
      "Développé couché",
      "Soulevé de terre",
      "Squat",
    ])
  })

  test("with two indicators takes the muscle of this exercise", () => {
    expect(fieldsOfTemplate("two", ALL)).toMatchObject({
      muscles: ["chest"],
      indicators: ["volume", "intensity"],
    })
    expect(fieldsOfTemplate("two", [SQUAT]).muscles).toEqual(["quads"])
  })

  test.each(TEMPLATES)("« %s » is ready without any exercise", (template) => {
    const { exercises } = fieldsOfTemplate(template, [])
    expect(exercises).toEqual([])
  })
})

describe("a chart", () => {
  const chart: Chart = {
    ...BLANK,
    id: "chart",
    name: "Mes pecs",
    exercises: [chosen(BENCH)],
    goal: 67.5,
    data: {} as Chart["data"],
  }

  test("comes back as it was", () => {
    expect(chartOf(fieldsOfChart(chart, "fr"))).toEqual({
      ...settingsOf(chart),
      name: "Mes pecs",
    })
  })

  test("writes its goal like its owner", () => {
    expect(fieldsOfChart(chart, "fr").goal).toBe("67,5")
    expect(fieldsOfChart(chart, "en").goal).toBe("67.5")
    expect(fieldsOfChart({ ...chart, goal: null }, "fr").goal).toBe("")
  })

  test("has no name when there is only a space", () => {
    expect(chartOf(fields({ name: "  " })).name).toBeNull()
    expect(chartOf(fields({ name: " Dos " })).name).toBe("Dos")
  })

  test.each([
    ["", null, undefined],
    ["  ", null, undefined],
    ["70", 70, undefined],
    ["67,5", 67.5, undefined],
    ["0", null, "errors.invalid_goal"],
    ["-5", null, "errors.invalid_goal"],
    ["lourd", null, "errors.invalid_goal"],
  ])("with « %s » as a goal saves %s", (goal, saved, error) => {
    expect(chartOf(fields({ goal })).goal).toBe(saved)
    expect(goalError(fields({ goal }))).toBe(error)
  })

  test("asks for new numbers only when they change", () => {
    const question = questionOf(fields({ exercises: [chosen(BENCH)] }))
    const looks = { goal: "70", unit: "percent", colors: { a: 2 }, trend: true }
    expect(
      questionOf(
        fields({
          exercises: [chosen(BENCH)],
          name: "Mes pecs",
          ...looks,
        } as Partial<ChartFields>)
      )
    ).toEqual(question)
    expect(questionOf(fields({ by: "week" }))).not.toEqual(questionOf(BLANK))
  })
})

test("a method or a workout without a button any more is not kept", () => {
  const before = fields({
    methods: ["top_set", "classic"],
    workouts: ["Push", "Pull"],
  })
  const data = {
    methods: ["classic" as const],
    workouts: [{ name: "Push", is_deleted: false }],
  }
  expect(withoutGone(before, data)).toMatchObject({
    methods: ["classic"],
    workouts: ["Push"],
  })
  // Until the answer comes, everything stays.
  expect(withoutGone(before, undefined)).toBe(before)
})

describe("the search", () => {
  const nameOf = (muscle: Muscle) => i18n.getFixedT("fr")(`muscle.${muscle}`)
  const found = (query: string, changes: Partial<ChartFields> = {}) =>
    choicesFor(query, fields(changes), ALL, nameOf).map(({ id }) => id)

  test("offers what was done, the most first, then the muscles", () => {
    expect(found("")).toEqual([
      "Gainage",
      "Développé couché",
      "Squat",
      "Rowing",
      "Soulevé de terre",
      "Presse",
      "chest",
      "back",
      "abs",
      "quads",
    ])
  })

  test("offers the muscles first when the sets add up", () => {
    expect(found("", { indicators: ["volume"] }).slice(0, 5)).toEqual([
      "chest",
      "back",
      "abs",
      "quads",
      "Gainage",
    ])
  })

  test("finds both, without the accents", () => {
    expect(found("de")).toEqual(["Développé couché", "Soulevé de terre"])
    expect(found("quad")).toEqual(["quads"])
    expect(found("dips")).toEqual([])
  })

  test("does not offer what is already there", () => {
    const taken = { exercises: [chosen(SQUAT)], muscles: ["quads" as const] }
    expect(found("", taken)).not.toContain("Squat")
    expect(found("", taken)).not.toContain("quads")
  })

  test("only offers muscles when the exercises are too many", () => {
    const exercises = Array.from({ length: MOST_EXERCISES }, (_, index) =>
      chosen(exercise(`Exercice ${index}`, 1, 10))
    )
    expect(found("", { exercises })).toEqual(["chest", "back", "abs", "quads"])
  })
})

describe("one more exercise or muscle", () => {
  test("comes last, and leaves alone", () => {
    const one = withChoice(BLANK, { id: BENCH.id, exercise: BENCH })
    const two = withChoice(one, { id: "back", muscle: "back" })
    expect(two).toMatchObject({ exercises: [chosen(BENCH)], muscles: ["back"] })
    expect(withoutChoice(two, BENCH.id).exercises).toEqual([])
    expect(withoutChoice(two, "back").muscles).toEqual([])
  })

  test.each([
    ["all", null],
    ["muscle", null],
    ["method", "method"],
    ["exercise", "exercise"],
    ["workout", "workout"],
  ] as const)("changes one curve per %s into %s", (split, after) => {
    const before = fields({ split })
    expect(withChoice(before, { id: "back", muscle: "back" }).split).toBe(after)
  })
})

test.each<[Indicator[], Indicator, Indicator[]]>([
  [["volume"], "intensity", ["volume", "intensity"]],
  // The third one takes the place of the second.
  [["volume", "intensity"], "workouts", ["volume", "workouts"]],
  [["volume", "intensity"], "volume", ["intensity"]],
  // One of them always stays.
  [["volume"], "volume", ["volume"]],
])("%j, then %s: %j", (before, picked, after) => {
  expect(withIndicator(before, picked)).toEqual(after)
})

test("the goal goes away with its unit", () => {
  const { goal, indicators } = fields({ goal: "70" })
  const picked = (...names: Indicator[]) =>
    names.reduce(withPicked, { goal, indicators })
  expect(picked("volume")).toEqual({
    goal: "70",
    indicators: ["heaviest_weight", "volume"],
  })
  expect(picked("volume", "heaviest_weight")).toEqual({
    goal: "",
    indicators: ["volume"],
  })
  expect(picked("estimated_strength", "heaviest_weight").goal).toBe("70")
})

test("a change in % has no goal, but the bars of a week do", () => {
  expect(canHaveGoal({ unit: "real" }, "line")).toBe(true)
  expect(canHaveGoal({ unit: "percent" }, "line")).toBe(false)
  expect(canHaveGoal({ unit: "percent" }, "week")).toBe(true)
})

test("everything is the same as nothing", () => {
  expect(toggled([], "a", ["a", "b", "c"])).toEqual(["a"])
  expect(toggled(["a"], "b", ["a", "b", "c"])).toEqual(["a", "b"])
  expect(toggled(["a", "b"], "c", ["a", "b", "c"])).toEqual([])
  expect(toggled(["a"], "a", ["a", "b", "c"])).toEqual([])
})

describe("the colours", () => {
  test("stay when curves come and go", () => {
    const before = withColors({}, curves("a", "b"))
    expect(before).toEqual({ a: 1, b: 2 })
    const without = withColors(before, curves("b"))
    expect(without).toEqual({ a: 1, b: 2 })
    // The one that is not there keeps its own, and a new one can have it meanwhile.
    expect(withColors(without, curves("b", "c"))).toEqual({ a: 1, b: 2, c: 1 })
  })

  test("are not the same once a curve is back", () => {
    const swapped = withColors({ a: 1 }, curves("b"))
    expect(swapped).toEqual({ a: 1, b: 1 })
    expect(withColors(swapped, curves("b", "a"))).toEqual({ a: 2, b: 1 })
  })

  test("of two curves are never the same: they swap", () => {
    expect(painted({}, curves("a", "b", "c"), "a", 3)).toEqual({
      a: 3,
      b: 2,
      c: 1,
    })
    expect(painted({}, curves("a", "b"), "a", 6)).toEqual({ a: 6, b: 2 })
    expect(painted({}, curves("a", "b"), "a", 1)).toEqual({ a: 1, b: 2 })
  })

  test("are a hundred at most, and those on the screen come first", () => {
    const old = Object.fromEntries(
      Array.from({ length: 100 }, (_, index) => [`old ${index}`, 1])
    )
    const colors = withColors(old, curves("a", "b"))
    expect(Object.keys(colors)).toHaveLength(100)
    expect(colors).toMatchObject({ a: 1, b: 2 })
  })
})

test.each<[Partial<ChartFields>, boolean]>([
  [{}, true],
  [{ indicators: ["volume", "heaviest_weight"] }, true],
  [{ indicators: ["volume", "intensity"] }, false],
  [{ exercises: [chosen(BENCH)] }, false],
  [{ muscles: ["chest"] }, false],
])("%j needs an exercise or a muscle: %s", (changes, needs) => {
  expect(needsChoice(fields(changes))).toBe(needs)
})
