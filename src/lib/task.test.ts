import { afterAll, beforeAll, beforeEach, describe, expect, test } from "vitest"

import i18n from "./i18n"
import {
  capsOf,
  capsOfMethod,
  METHODS,
  restText,
  setRows,
  taskHead,
  taskLine,
  taskName,
  taskShort,
  weightText,
  type Method,
  type Task,
} from "./task"

type Line = [
  weight: number | null,
  reps: number | [least: number, most: number],
  rest?: number,
]

const of = (method: Method, name: string, ...sets: Line[]): Task => ({
  method,
  rounds: null,
  rest_seconds: null,
  exercises: [
    {
      name,
      muscle: null,
      sets: sets.map(([weight_kg, reps, rest = 90]) => {
        const [least, most = null] = [reps].flat()
        return { weight_kg, reps: least, reps_max: most, rest_seconds: rest }
      }),
    },
  ],
})
const group = (
  method: Method,
  rounds: number,
  rest: number,
  ...names: string[]
): Task => ({
  method,
  rounds,
  rest_seconds: rest,
  exercises: names.map((name) => ({
    name,
    muscle: null,
    sets: [{ weight_kg: 10, reps: 12, reps_max: null, rest_seconds: null }],
  })),
})

const TOP_SET = of(
  "top_set",
  "Squat",
  [60, 5, 180],
  [50, 8, 120],
  [50, 8, 120],
  [50, 8, 120]
)

let before: string
beforeAll(() => void (before = i18n.language))
afterAll(() => i18n.changeLanguage(before))

describe("in French", () => {
  beforeEach(() => i18n.changeLanguage("fr"))

  test.each<[string, Task, string]>([
    [
      "the same sets",
      of("classic", "A", [30, 10], [30, 10], [30, 10], [30, 10]),
      "4 × 10 à 30 kg, repos 1 min 30",
    ],
    [
      "at bodyweight, without a rest",
      of("classic", "A", [null, 8, 0], [null, 8, 0]),
      "2 × 8 au poids du corps, sans repos",
    ],
    [
      "a weight that goes down",
      of("drop_set", "A", [25, 10, 0], [20, 10, 0], [15, 12, 90]),
      "3 séries, de 25 à 15 kg",
    ],
    [
      "a weight that goes up",
      of("classic", "A", [50, 10], [55, 10], [60, 10]),
      "3 × 10, de 50 à 60 kg, repos 1 min 30",
    ],
    [
      "a weight that goes up and down",
      of("classic", "A", [50, 10], [62.5, 10], [40, 10]),
      "3 × 10, de 40 à 62,5 kg, repos 1 min 30",
    ],
    [
      "one set at bodyweight",
      of("classic", "A", [20, 10], [null, 10]),
      "2 × 10, repos 1 min 30",
    ],
    [
      "a range",
      of("classic", "A", [30, [8, 12]], [30, [8, 12]]),
      "2 × 8-12 à 30 kg, repos 1 min 30",
    ],
    [
      "ranges that are not the same",
      of("classic", "A", [30, [8, 12]], [30, 8]),
      "2 séries à 30 kg, repos 1 min 30",
    ],
    ["a top set and the others", TOP_SET, "1 × 5 à 60 kg, puis 3 × 8 à 50 kg"],
    ["a bi-set", group("bi_set", 3, 90, "A", "B"), "3 séries, repos 1 min 30"],
    ["a circuit", group("circuit", 1, 0, "A", "B"), "1 tour, sans repos"],
  ])("says %s in one line", (_, task, text) => {
    expect(taskLine(task, i18n).replaceAll("\u00a0", " ")).toBe(text)
  })

  test.each<[Task, string]>([
    [TOP_SET, "1 + 3"],
    [of("classic", "A", [30, 10], [40, 10]), "2 × 10"],
    [of("drop_set", "A", [30, 10], [20, 12]), "2 séries"],
    [group("superset", 4, 90, "A", "B"), "4 séries"],
    [group("circuit", 3, 60, "A", "B"), "3 tours"],
  ])("says how many times on a card (%#)", (task, text) => {
    expect(taskShort(task, i18n).replaceAll("\u00a0", " ")).toBe(text)
  })

  test.each<[Task, string]>([
    [TOP_SET, "Squat"],
    [
      group("bi_set", 3, 90, "A", "B"),
      "3 séries, repos 1 min 30 après les deux",
    ],
    [group("superset", 3, 0, "A", "B"), "3 séries, sans repos"],
    [
      group("circuit", 3, 60, "A", "B"),
      "3 tours, repos 1 min après chaque tour",
    ],
  ])("gives a title to a table (%#)", (task, text) => {
    expect(taskHead(task, i18n).replaceAll("\u00a0", " ")).toBe(text)
  })

  test("names a task after its exercises", () => {
    expect(taskName(TOP_SET)).toBe("Squat")
    expect(taskName(group("superset", 3, 90, "Curl", "Dips"))).toBe(
      "Curl + Dips"
    )
    expect(
      taskName(group("circuit", 3, 90, "Pompes", "Dips sur banc", "Gainage"))
    ).toBe("Pompes, dips sur banc, gainage")
  })

  test("puts the same set several times in a row on one line", () => {
    const namesOf = (task: Task) =>
      setRows(task, i18n).map(({ name }) => name.replaceAll("\u00a0", " "))

    expect(namesOf(TOP_SET)).toEqual(["Top set", "Back-off 1 à 3"])
    expect(
      namesOf(of("classic", "A", [30, 10], [30, 10], [40, 10], [30, 10]))
    ).toEqual(["1 à 2", "3", "4"])
    expect(
      namesOf(of("classic", "A", [30, [8, 12]], [30, [8, 12]], [30, 8]))
    ).toEqual(["1 à 2", "3"])
    // A back-off set is never on the line of the top set, even when it says the same.
    expect(namesOf(of("top_set", "A", [30, 10], [30, 10]))).toEqual([
      "Top set",
      "Back-off 1",
    ])
  })
})

test("speaks English too", async () => {
  await i18n.changeLanguage("en")

  expect(taskLine(TOP_SET, i18n).replaceAll("\u00a0", " ")).toBe(
    "1 × 5 at 60 kg, then 3 × 8 at 50 kg"
  )
  expect(weightText(null, i18n)).toBe("Bodyweight")
})

test.each([
  [45, "45 s"],
  [60, "1 min"],
  [65, "1 min 05"],
  [90, "1 min 30"],
  [3600, "60 min"],
])("a rest of %i seconds is « %s »", (seconds, text) => {
  expect(restText(seconds, i18n).replaceAll("\u00a0", " ")).toBe(text)
})

describe("the capsules", () => {
  const heights = (task: Task) => capsOf(task).map(({ height }) => height)

  test("are one for each set, and the top set is the highest", () => {
    expect(capsOf(TOP_SET)).toEqual([
      { height: 100, isSoft: false, parts: 1 },
      { height: 68, isSoft: true, parts: 1 },
      { height: 68, isSoft: true, parts: 1 },
      { height: 68, isSoft: true, parts: 1 },
    ])
  })

  test("go down in a drop set, whatever the weights", () => {
    expect(heights(of("drop_set", "A", [20, 10], [30, 10], [40, 10]))).toEqual([
      100, 70, 40,
    ])
  })

  test("are cut in as many parts as there are exercises, five at most", () => {
    expect(capsOf(group("bi_set", 3, 90, "A", "B"))).toEqual(
      Array(3).fill({ height: 100, isSoft: false, parts: 2 })
    )
    expect(
      capsOf(group("circuit", 1, 90, ..."ABCDEFG".split("")))[0].parts
    ).toBe(5)
  })

  test("are twelve at most", () => {
    expect(capsOf(group("circuit", 50, 90, "A", "B"))).toHaveLength(12)
  })

  test("stand for a method before there is a task", () => {
    const heights = (method: Method) =>
      capsOfMethod(method).map(({ height }) => height)
    expect(heights("classic")).toEqual([100, 100, 100, 100])
    expect(heights("top_set")).toEqual([100, 68, 68, 68])
    expect(heights("drop_set")).toEqual([100, 80, 60, 40])
    const parts = METHODS.map((method) => capsOfMethod(method)[0].parts)
    expect(parts).toEqual([1, 1, 1, 2, 2, 4])
  })
})
