import { describe, expect, test } from "vitest"

import demo from "../../design/demo.json" with { type: "json" }
import { METHODS, type Method, type Task } from "./task"
import {
  countLimits,
  countOf,
  heavierSet,
  isTaskValid,
  lineErrors,
  newTask,
  repsError,
  newExercises,
  restError,
  taskFieldsOf,
  taskOf,
  weightError,
  withCount,
  withDash,
  withExercise,
  withKnown,
  withMethod,
  withMoved,
  withMuscle,
  withNewName,
  withOneMore,
  withoutExercise,
  withSet,
  type SetFields,
  type TaskFields,
} from "./task-form"

const WORKOUTS = Object.values(demo.workouts).flat() as { tasks: Task[] }[]
const TASKS = WORKOUTS.flatMap(({ tasks }) => tasks)

const weights = ({ exercises }: TaskFields) =>
  exercises.flatMap(({ sets }) => sets.map(({ weight }) => weight))
const all = ({ exercises }: TaskFields, field: keyof SetFields) =>
  exercises.flatMap(({ sets }) => sets.map((set) => set[field]))
const named = (method: Method, ...names: string[]) =>
  names.reduce(
    (fields, name, index) => withExercise(fields, index, { name }),
    newTask(method)
  )

test("a task goes to the form and back to the API", () => {
  expect(new Set(TASKS.map(({ method }) => method)).size).toBe(METHODS.length)
  // Some of them have a range.
  expect(TASKS.some(({ exercises }) => exercises[0].sets[0].reps_max)).toBe(
    true
  )
  for (const task of TASKS) {
    // The API gives them an identifier.
    const exercises = task.exercises.map(({ name, muscle, sets }) => ({
      name,
      muscle,
      sets,
    }))
    const saved = { ...task, exercises }
    expect(taskOf(taskFieldsOf(task, "fr"))).toEqual(saved)
    expect(taskOf(taskFieldsOf(task, "en"))).toEqual(saved)
    expect(isTaskValid(taskFieldsOf(task, "fr"))).toBe(true)
  }
})

test.each<[Method, number, string[], string[]]>([
  ["classic", 4, ["10", "10", "10", "10"], ["90", "90", "90", "90"]],
  ["top_set", 3, ["5", "8", "8", "8"], ["180", "120", "120", "120"]],
  ["drop_set", 3, ["10", "10", "10"], ["0", "0", "90"]],
  ["bi_set", 3, ["12", "12"], ["", ""]],
  ["superset", 3, ["12", "12"], ["", ""]],
  ["circuit", 3, ["15", "15", "15"], ["", "", ""]],
])("a new %s only needs its names", (method, count, reps, rests) => {
  const fields = newTask(method)

  expect(countOf(fields)).toBe(count)
  expect(all(fields, "reps")).toEqual(reps)
  expect(all(fields, "rest")).toEqual(rests)
  expect(fields.rest).toBe(method === "circuit" ? "60" : "90")
  expect(lineErrors(fields)).toEqual([])
  expect(isTaskValid(fields)).toBe(false)
  const names = fields.exercises.map((_, index) => `${index + 1}`)
  expect(isTaskValid(named(method, ...names))).toBe(true)
})

describe("the first line fills the next ones", () => {
  test("as long as they say the same", () => {
    let fields = withSet(newTask("classic"), 0, 0, "weight", "60")
    expect(weights(fields)).toEqual(["60", "60", "60", "60"])

    fields = withSet(fields, 0, 2, "weight", "70")
    expect(weights(fields)).toEqual(["60", "60", "70", "60"])

    fields = withSet(fields, 0, 0, "weight", "65")
    expect(weights(fields)).toEqual(["65", "65", "70", "65"])
  })

  test("from the first back-off set, and not from the top set", () => {
    const top = withSet(newTask("top_set"), 0, 0, "weight", "60")
    expect(weights(top)).toEqual(["60", "", "", ""])

    const fields = withSet(top, 0, 1, "weight", "50")
    expect(weights(fields)).toEqual(["60", "50", "50", "50"])
  })

  test("only for the number of times in a drop set", () => {
    let fields = withSet(newTask("drop_set"), 0, 0, "weight", "25")
    fields = withSet(fields, 0, 0, "rest", "10")
    fields = withSet(fields, 0, 0, "reps", "12")

    expect(weights(fields)).toEqual(["25", "", ""])
    expect(all(fields, "rest")).toEqual(["10", "0", "90"])
    expect(all(fields, "reps")).toEqual(["12", "12", "12"])
  })

  test("and never the other exercises", () => {
    const fields = withSet(newTask("bi_set"), 0, 0, "weight", "8")
    expect(weights(fields)).toEqual(["8", ""])
  })
})

describe("the number of sets", () => {
  test("goes up with a copy of the last one, and down", () => {
    let fields = withSet(newTask("classic"), 0, 3, "weight", "20")
    fields = withCount(fields, 5)
    expect(weights(fields)).toEqual(["", "", "", "20", "20"])
    expect(weights(withCount(fields, 2))).toEqual(["", ""])
  })

  test("does not count the top set", () => {
    const fields = withCount(newTask("top_set"), 1)
    expect(all(fields, "reps")).toEqual(["5", "8"])
    expect(countOf(fields)).toBe(1)
  })

  test("is the one of the rounds in a group", () => {
    const fields = withCount(newTask("circuit"), 5)
    expect(fields.exercises).toHaveLength(3)
    expect(taskOf(fields).rounds).toBe(5)
  })

  test.each<[Method, number, number]>([
    ["classic", 1, 50],
    ["top_set", 1, 49],
    ["drop_set", 2, 50],
    ["bi_set", 1, 50],
    ["superset", 1, 50],
    ["circuit", 1, 50],
  ])("of a %s goes from %i to %i", (method, min, max) => {
    expect(countLimits(method)).toEqual({ min, max })
  })
})

describe("another method", () => {
  const typed = withSet(named("classic", "Curl"), 0, 0, "weight", "20")

  test("changes nothing when it is the same one", () => {
    expect(withMethod(typed, "classic")).toBe(typed)
  })

  test("keeps the sets of an exercise", () => {
    const fields = withMethod(typed, "drop_set")
    expect(fields.exercises).toEqual(typed.exercises)
    expect(fields.method).toBe("drop_set")
  })

  test("keeps the first set in a group", () => {
    const [first, ...others] = withMethod(typed, "superset").exercises
    expect(first).toEqual({
      name: "Curl",
      sets: [{ weight: "20", reps: "10", rest: "" }],
    })
    expect(others).toHaveLength(1)
    expect(isTaskValid(withMethod(typed, "circuit"))).toBe(false)
    expect(withMethod(typed, "circuit").exercises).toHaveLength(3)
  })

  test("keeps the exercises of a group, as many as it can hold", () => {
    const circuit = named("circuit", "A", "B", "C")
    const names = (method: Method) =>
      withMethod(circuit, method).exercises.map(({ name }) => name)

    expect(names("bi_set")).toEqual(["A", "B"])
    expect(names("classic")).toEqual(["A"])
    // Nothing was typed in the first one.
    const late = withExercise(newTask("circuit"), 1, { name: "B" })
    expect(withMethod(late, "classic").exercises[0].name).toBe("B")
  })

  test("does the only set of a group several times", () => {
    const pair = withSet(named("bi_set", "A", "B"), 0, 0, "weight", "8")
    const topSet = withMethod(pair, "top_set")
    expect(weights(topSet)).toEqual(["8", "8", "8", "8"])
    expect(all(topSet, "reps")).toEqual(["12", "8", "8", "8"])
    expect(all(topSet, "rest")).toEqual(["180", "120", "120", "120"])
    const classic = withMethod(pair, "classic")
    expect(all(classic, "reps")).toEqual(["12", "12", "12", "12"])
    expect(all(classic, "rest")).toEqual(["90", "90", "90", "90"])
  })

  test("keeps a single set, with its rest where the method has one", () => {
    const single = [{ weight: "100", reps: "3", rest: "240" }]
    const heavy = withExercise(typed, 0, { sets: single })
    expect(withMethod(heavy, "top_set").exercises[0].sets).toEqual([
      ...single,
      ...Array(3).fill({ weight: "100", reps: "8", rest: "120" }),
    ])
    expect(withMethod(heavy, "drop_set").exercises[0].sets).toEqual([
      ...Array(2).fill({ weight: "100", reps: "3", rest: "0" }),
      ...single,
    ])
  })
})

test("a circuit gets one more exercise, loses one and changes its order", () => {
  const circuit = named("circuit", "A", "B", "C")
  const names = ({ exercises }: TaskFields) =>
    exercises.map(({ name }) => name).join()

  const more = withOneMore(withSet(circuit, 2, 0, "reps", "20"))
  expect(names(more)).toBe("A,B,C,")
  expect(more.exercises[3].sets).toEqual([{ weight: "", reps: "20", rest: "" }])
  expect(names(withoutExercise(circuit, 1))).toBe("A,C")
  expect(names(withMoved(circuit, 2, 0))).toBe("C,A,B")
})

describe("what the API refuses", () => {
  test.each([
    ["", undefined],
    ["42,5", undefined],
    ["42.125", undefined],
    ["0", "errors.invalid_weight"],
    ["-5", "errors.invalid_weight"],
    ["42,1234", "errors.invalid_weight"],
    ["lourd", "errors.invalid_weight"],
  ])("a weight of « %s » (%s)", (text, error) => {
    expect(weightError(text)).toBe(error)
  })

  test.each([
    ["1", undefined],
    ["1000", undefined],
    ["1001", "errors.too_many_reps"],
    ["0", "errors.reps_missing"],
    ["", "errors.reps_missing"],
    ["8,5", "errors.reps_missing"],
    ["8-12", undefined],
    [" 8-12 ", undefined],
    ["8-1000", undefined],
    ["8-1001", "errors.too_many_reps"],
    ["12-8", "errors.reps_missing"],
    ["8-8", "errors.reps_missing"],
    ["0-8", "errors.reps_missing"],
    ["8-", "errors.reps_missing"],
    ["8-10-12", "errors.reps_missing"],
  ])("« %s » times (%s)", (text, error) => {
    expect(repsError(text)).toBe(error)
  })

  test.each([
    ["", undefined],
    ["0", undefined],
    ["3600", undefined],
    ["3601", "errors.invalid_rest"],
    ["-1", "errors.invalid_rest"],
    ["1 min", "errors.invalid_rest"],
  ])("a rest of « %s » (%s)", (text, error) => {
    expect(restError(text)).toBe(error)
  })

  test("each thing once, and only what the method uses", () => {
    let fields = withSet(newTask("classic"), 0, 0, "weight", "?")
    fields = withSet(fields, 0, 0, "reps", "")
    fields = { ...fields, rest: "?" }
    expect(lineErrors(fields)).toEqual([
      "errors.invalid_weight",
      "errors.reps_missing",
    ])
    expect(lineErrors({ ...newTask("bi_set"), rest: "?" })).toEqual([
      "errors.invalid_rest",
    ])
  })
})

test("warns when a drop set does not go down", () => {
  const drop = (...typed: string[]) =>
    typed.reduce(
      (fields, weight, index) => withSet(fields, 0, index, "weight", weight),
      newTask("drop_set")
    )

  expect(heavierSet(drop("25", "20", "15"))).toBeUndefined()
  expect(heavierSet(drop("25", "25", "15"))).toBe(2)
  expect(heavierSet(drop("25", "20", "22,5"))).toBe(3)
  // Nothing to compare with.
  expect(heavierSet(drop("", "", ""))).toBeUndefined()
  expect(heavierSet({ ...drop("20", "25", "30"), method: "classic" })).toBe(
    undefined
  )
})

test("what is typed is already a task", () => {
  const fields = withSet(newTask("bi_set"), 0, 0, "reps", "")

  expect(taskOf(fields, "Exercice")).toMatchObject({
    rounds: 3,
    rest_seconds: 90,
    exercises: [
      { name: "Exercice", sets: [{ weight_kg: null, reps: 0 }] },
      { name: "Exercice", sets: [{ weight_kg: null, reps: 12 }] },
    ],
  })
})

test.each([
  ["8", "8"],
  ["8-12", "8-12"],
  ["8,", "8-"],
  ["8.12", "8-12"],
  ["8 – 12", "8-12"],
  ["8 / 12", "8-12"],
  [" 8", "8"],
])("a phone keypad writes « %s » as « %s »", (typed, text) => {
  expect(withDash(typed)).toBe(text)
})

describe("the exercises of the member", () => {
  const KNOWN = [
    { name: "Développé couché", muscle: "chest" },
    { name: "Fentes", muscle: null },
  ] as const
  const fields = named("circuit", "developpe couche", "Curl", "fentes ")

  test("are not new, whatever their accents and their case", () => {
    expect(newExercises(fields, [...KNOWN])).toEqual([
      { name: "Curl", muscle: "biceps" },
    ])
  })

  test("keep their name and their muscle, and a new one gets its own", () => {
    const { exercises } = taskOf(withKnown(fields, [...KNOWN]))
    expect(exercises.map(({ name, muscle }) => [name, muscle])).toEqual([
      ["Développé couché", "chest"],
      ["Curl", "biceps"],
      // The site does not say it for them.
      ["Fentes", null],
    ])
  })

  test("are asked once when they come back, and the answer is for both", () => {
    const twice = named("superset", "Curl", "curl")
    expect(newExercises(twice, [])).toEqual([
      { name: "Curl", muscle: "biceps" },
    ])
    const said = withMuscle(twice, "Curl", "forearms")
    expect(said.exercises.map(({ muscle }) => muscle)).toEqual([
      "forearms",
      "forearms",
    ])
    const none = withMuscle(twice, "Curl", null)
    expect(newExercises(none, [])).toEqual([{ name: "Curl", muscle: null }])
  })

  test("lose what was said of the muscle with their name", () => {
    const said = withMuscle(named("classic", "Curl"), "Curl", "forearms")
    expect(newExercises(withNewName(said, 0, "Squat"), [])).toEqual([
      { name: "Squat", muscle: "quads" },
    ])
  })
})
