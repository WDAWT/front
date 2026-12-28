import { afterAll, beforeAll, describe, expect, test } from "vitest"

import type { Workout } from "@/api/members"

import type { Muscle } from "./exercise"
import i18n from "./i18n"
import {
  byMonth,
  capsOfDone,
  countSets,
  dayError,
  doneRepsError,
  doneSetName,
  doneTasks,
  hasLast,
  lastOf,
  lastText,
  logErrors,
  logTasksFrom,
  logTasksOf,
  musclesOf,
  musclesText,
  plannedSet,
  plannedText,
  recordName,
  withDone,
  withOneMoreSet,
  withoutSet,
  workedText,
  type LastPerformances,
  type LogTask,
  type WorkoutLog,
} from "./log"
import type { Method } from "./task"

type Line = [weight: number | null, reps: number, most?: number]

const planned = (
  method: Method,
  rounds: number | null,
  ...exercises: [id: string, ...Line[]][]
): Workout["tasks"][number] => ({
  method,
  rounds,
  rest_seconds: null,
  exercises: exercises.map(([id, ...sets]) => ({
    exercise_id: id,
    name: id,
    muscle: null,
    sets: sets.map(([weight_kg, reps, reps_max = null]) => ({
      weight_kg,
      reps,
      reps_max,
      rest_seconds: 90,
    })),
  })),
})
const workoutOf = (...tasks: Workout["tasks"]) => ({ tasks }) as Workout

type Before = [method: Method, ...Line[]] | null
/** What the API says of each exercise, task by task. */
const before = (...tasks: { [id: string]: Before }[]): LastPerformances => ({
  tasks: tasks.map((exercises) => ({
    method: "classic",
    exercises: Object.entries(exercises).map(([name, last]) => ({
      exercise_id: name,
      name,
      last: last && {
        done_on: "2026-12-17",
        method: last[0],
        sets: (last.slice(1) as Line[]).map(([weight_kg, reps]) => ({
          weight_kg,
          reps,
          is_record: false,
        })),
      },
    })),
  })),
})

/** « 60 × 5 », one set after the other. */
const task = (
  method: Method,
  ...exercises: [name: string, muscle: Muscle | null, ...sets: string[]][]
): LogTask => ({
  method,
  exercises: exercises.map(([name, muscle, ...sets]) => ({
    exercise_id: name,
    name,
    muscle,
    plan: [],
    sets: sets.map((set) => {
      const [weight, reps] = set.split(" × ")
      return { weight, reps }
    }),
  })),
})
const textsOf = (tasks: LogTask[]) =>
  tasks.map(({ exercises }) =>
    exercises.map(({ sets }) =>
      sets.map(({ weight, reps }) => `${weight} × ${reps}`)
    )
  )

/** So that these texts are easy to read here. */
const plain = (text?: string) => text?.replace(/\u00a0/g, " ")

let language: string
beforeAll(() => {
  language = i18n.language
  return void i18n.changeLanguage("fr")
})
afterAll(() => void i18n.changeLanguage(language))

describe("what the form starts from", () => {
  test("is the last time, with as many sets as planned", () => {
    const workout = workoutOf(
      planned("top_set", null, ["Bench", [60, 5], [50, 8], [50, 8], [50, 8]]),
      planned("classic", null, ["Press", [27.5, 8, 12], [27.5, 8, 12]])
    )
    const last = before(
      { Bench: ["top_set", [62.5, 4], [50, 8], [47.5, 9]] },
      { Press: ["classic", [30, 8], [30, 7], [30, 6]] }
    )
    expect(textsOf(logTasksOf(workout, last, "fr"))).toEqual([
      // One set was not done then: it starts from the one before.
      [["62,5 × 4", "50 × 8", "47,5 × 9", "47,5 × 9"]],
      [["30 × 8", "30 × 7"]],
    ])
    expect(textsOf(logTasksOf(workout, last, "en"))[0][0][0]).toBe("62.5 × 4")
  })

  test("is the programme for the back-off sets, when only the top set was done", () => {
    const workout = workoutOf(
      planned("top_set", null, ["Bench", [100, 5], [80, 8], [80, 8]])
    )
    const last = before({ Bench: ["top_set", [102.5, 4]] })
    expect(textsOf(logTasksOf(workout, last, "fr"))).toEqual([
      [["102,5 × 4", "80 × 8", "80 × 8"]],
    ])
  })

  test("is the programme the first time, or when another method was used", () => {
    const workout = workoutOf(
      planned("classic", null, ["Press", [27.5, 8, 12], [null, 10]]),
      planned("drop_set", null, ["Cable", [25, 10], [20, 10]])
    )
    const last = before({ Press: null }, { Cable: ["classic", [30, 12]] })
    expect(textsOf(logTasksOf(workout, last, "fr"))).toEqual([
      [["27,5 × 8", " × 10"]],
      [["25 × 10", "20 × 10"]],
    ])
    expect(hasLast(workout, last)).toBe(false)
    const other = before({ Press: ["classic", [30, 8]] }, { Cable: null })
    expect(hasLast(workout, other)).toBe(true)
  })

  test("has a set for each round of a group", () => {
    const workout = workoutOf(
      planned("bi_set", 3, ["Curl", [12, 12]], ["Dips", [null, 15]])
    )
    const last = before({ Curl: ["bi_set", [14, 10]], Dips: null })
    expect(textsOf(logTasksOf(workout, last, "fr"))).toEqual([
      [
        ["14 × 10", "14 × 10", "14 × 10"],
        [" × 15", " × 15", " × 15"],
      ],
    ])
  })

  test("is what was written, to correct it", () => {
    const log = {
      tasks: [
        {
          method: "classic",
          exercises: [
            {
              exercise_id: "a",
              name: "Press",
              muscle: "shoulders",
              sets: [{ weight_kg: 27.5, reps: 9, is_record: true }],
              previous: null,
            },
          ],
        },
      ],
    } as Pick<WorkoutLog, "tasks"> as WorkoutLog
    expect(logTasksFrom(log, undefined, "fr")).toEqual([
      {
        method: "classic",
        exercises: [
          {
            exercise_id: "a",
            name: "Press",
            muscle: "shoulders",
            plan: [],
            sets: [{ weight: "27,5", reps: "9" }],
          },
        ],
      },
    ])
  })
})

test("the last time is only the one of the same exercise", () => {
  const last = before({ Bench: ["classic", [60, 8]] })
  expect(lastOf(last, 0, 0, "Bench")?.done_on).toBe("2026-12-17")
  expect(lastOf(last, 0, 0, "Press")).toBeNull()
  expect(lastOf(last, 1, 0, "Bench")).toBeNull()
  expect(lastOf(undefined, 0, 0, "Bench")).toBeNull()
})

describe("beside a set", () => {
  /** What is written beside each set. */
  const plans = (tasks: LogTask[]) =>
    tasks.map(({ exercises }) =>
      exercises.map((exercise) =>
        exercise.sets.map((set) => {
          const planned = plannedSet(exercise, set)
          return planned && plain(plannedText(planned, i18n))
        })
      )
    )

  test("what was planned", () => {
    const workout = workoutOf(
      planned("classic", null, ["Press", [27.5, 8, 12], [null, 10]]),
      planned("circuit", 2, ["Row", [40, 12]], ["Dips", [null, 15]])
    )
    const tasks = logTasksOf(workout, before(), "fr")
    expect(plans(tasks)).toEqual([
      [["27,5 kg × 8-12", "10 rép."]],
      // Every round is the same.
      [
        ["40 kg × 12", "40 kg × 12"],
        ["15 rép.", "15 rép."],
      ],
    ])
    expect(plans(withOneMoreSet(tasks, 0, 0))[0][0]).toEqual([
      "27,5 kg × 8-12",
      "10 rép.",
      // One more than planned.
      undefined,
    ])
    expect(plans(withOneMoreSet(tasks, 1, 1))[1][1]).toEqual(
      Array(3).fill("15 rép.")
    )
  })

  test("what was planned, even when another set was not done", () => {
    const workout = workoutOf(
      planned("classic", null, ["Row", [40, 12], [50, 10], [60, 8]])
    )
    const less = withoutSet(logTasksOf(workout, before(), "fr"), 0, 0, 0)
    expect(plans(less)).toEqual([[["50 kg × 10", "60 kg × 8"]]])
    const one = withoutSet(logTasksOf(workout, before(), "fr"), 0, 0, 2)
    expect(plans(withOneMoreSet(one, 0, 0))).toEqual([
      [["40 kg × 12", "50 kg × 10", "60 kg × 8"]],
    ])
  })

  describe("of a validated workout", () => {
    type Done = [method: Method, id: string, sets: number]
    const logOf = (...tasks: Done[]) =>
      ({
        tasks: tasks.map(([method, id, sets]) => ({
          method,
          exercises: [
            {
              exercise_id: id,
              name: id,
              muscle: null,
              sets: Array(sets).fill({ weight_kg: 1, reps: 1 }),
            },
          ],
        })),
      }) as unknown as WorkoutLog
    const workout = workoutOf(
      planned("classic", null, ["Row", [40, 8]]),
      planned("top_set", null, ["Bench", [100, 5], [80, 8], [80, 8]]),
      planned("classic", null, ["Row", [30, 15]])
    )
    const plannedOf = (...tasks: Done[]) =>
      plans(logTasksFrom(logOf(...tasks), workout, "fr")).map(([sets]) => sets)

    test("what was planned, wherever its task is", () => {
      expect(plannedOf(["top_set", "Bench", 3])).toEqual([
        ["100 kg × 5", "80 kg × 8", "80 kg × 8"],
      ])
      expect(plannedOf(["classic", "Row", 1], ["classic", "Row", 1])).toEqual([
        ["40 kg × 8"],
        ["30 kg × 15"],
      ])
    })

    test("nothing when it could be another task, or another set", () => {
      expect(plannedOf(["classic", "Row", 1])).toEqual([[undefined]])
      expect(plannedOf(["classic", "Bench", 1])).toEqual([[undefined]])
      // The heavy set, or one of the others.
      expect(plannedOf(["top_set", "Bench", 2])).toEqual([
        [undefined, "80 kg × 8"],
      ])
    })
  })

  test("its name", () => {
    expect(doneSetName("top_set", 0, i18n)).toBe("Top set")
    expect(doneSetName("top_set", 2, i18n)).toBe("Back-off 2")
    expect(doneSetName("classic", 0, i18n)).toBe("Série 1")
    expect(doneSetName("superset", 2, i18n)).toBe("Tour 3")
    expect(doneSetName("superset", 2, i18n, false)).toBe("Série 3")
  })
})

test("the last time, each set once", () => {
  const [{ exercises }] = before({
    Bench: ["top_set", [62.5, 4], [50, 8], [50, 8], [50, 7]],
  }).tasks
  expect(plain(lastText(exercises[0].last!, i18n))).toBe(
    "62,5 kg × 4, 50 kg × 8, 50 kg × 7"
  )
})

describe("while typing", () => {
  const change = (method: Method, index: number, ...typed: string[]) => {
    const [field, value] = typed as ["weight" | "reps", string]
    const tasks = [
      task(method, ["Bench", null, "60 × 8", "60 × 8", "60 × 8", "50 × 8"]),
    ]
    return textsOf(withDone(tasks, 0, 0, index, field, value))[0][0]
  }

  test("the first set fills the next ones that still say the same", () => {
    expect(change("classic", 0, "weight", "65")).toEqual([
      "65 × 8",
      "65 × 8",
      "65 × 8",
      "50 × 8",
    ])
    expect(change("classic", 1, "weight", "65")).toEqual([
      "60 × 8",
      "65 × 8",
      "60 × 8",
      "50 × 8",
    ])
  })

  test("the first back-off set does it for a top set", () => {
    expect(change("top_set", 0, "reps", "5")[1]).toBe("60 × 8")
    expect(change("top_set", 1, "reps", "9")).toEqual([
      "60 × 8",
      "60 × 9",
      "60 × 9",
      "50 × 9",
    ])
  })

  test("only the times follow in a drop set", () => {
    expect(change("drop_set", 0, "weight", "65")[1]).toBe("60 × 8")
    expect(change("drop_set", 0, "reps", "9")[1]).toBe("60 × 9")
  })

  test("without the top set, the others are classic sets", () => {
    const bench = ["Bench", null, "100 × 5", "80 × 8", "80 × 8"] as const
    const tasks = [task("top_set", [...bench])]
    expect(withoutSet(tasks, 0, 0, 1)[0].method).toBe("top_set")
    const less = withoutSet(tasks, 0, 0, 0)
    expect(less[0].method).toBe("classic")
    expect(textsOf(less)).toEqual([[["80 × 8", "80 × 8"]]])
    // Nothing was done at all.
    const alone = [task("top_set", ["Bench", null, "100 × 5"])]
    expect(withoutSet(alone, 0, 0, 0)[0].method).toBe("top_set")
  })

  test("a set comes and goes", () => {
    const tasks = [task("classic", ["Bench", null, "60 × 8", "55 × 9"])]
    expect(textsOf(withOneMoreSet(tasks, 0, 0))).toEqual([
      [["60 × 8", "55 × 9", "55 × 9"]],
    ])
    const less = withoutSet(tasks, 0, 0, 0)
    expect(textsOf(less)).toEqual([[["55 × 9"]]])
    const none = withoutSet(less, 0, 0, 0)
    expect(textsOf(none)).toEqual([[[]]])
    expect(none[0].exercises[0].name).toBe("Bench")
    expect(textsOf(withOneMoreSet(none, 0, 0))).toEqual([[[" × "]]])
  })
})

describe("what is wrong", () => {
  test.each([
    ["8", undefined],
    [" 12 ", undefined],
    ["1000", undefined],
    ["8-10", "errors.invalid_reps"],
    ["8,5", "errors.invalid_reps"],
    ["0", "errors.invalid_reps"],
    ["", "errors.invalid_reps"],
    ["1001", "errors.too_many_reps"],
  ])("« %s » times", (text, error) => {
    expect(doneRepsError(text)).toBe(error)
  })

  test("is said once, and never of a set that was removed", () => {
    expect(
      logErrors([task("classic", ["A", null, "60 × 8-10", "x × 8-10"])])
    ).toEqual(["errors.invalid_weight", "errors.invalid_reps"])
    expect(
      logErrors([
        task("classic", ["A", null, " × 8"]),
        task("classic", ["B", null]),
      ])
    ).toEqual([])
    expect(logErrors([task("classic", ["A", null])])).toEqual([
      "errors.empty_workout_log",
    ])
  })

  test.each([
    ["2026-12-24", undefined],
    ["2000-01-01", undefined],
    ["2026-12-25", "errors.future_workout"],
    ["1999-12-31", "errors.future_workout"],
    ["", "errors.future_workout"],
  ])("the day « %s »", (day, error) => {
    expect(dayError(day, "2026-12-24")).toBe(error)
  })
})

test("only what was done is sent", () => {
  const tasks = [
    task("classic", ["Bench", null]),
    task("bi_set", ["Curl", null, "12,5 × 10"], ["Dips", null]),
    task("classic", ["Pull-up", null, " × 8"]),
  ]
  expect(doneTasks(tasks)).toEqual([
    {
      method: "bi_set",
      exercises: [
        { exercise_id: "Curl", sets: [{ weight_kg: 12.5, reps: 10 }] },
      ],
    },
    {
      method: "classic",
      exercises: [
        { exercise_id: "Pull-up", sets: [{ weight_kg: null, reps: 8 }] },
      ],
    },
  ])
})

test("the sets, in all and for each muscle", () => {
  const tasks = [
    task("classic", ["Bench", "chest", "60 × 8", "60 × 8"]),
    task(
      "bi_set",
      ["Curl", "biceps", "12 × 10", "12 × 10"],
      ["Fly", "chest", "8 × 12"]
    ),
    task("classic", ["Truc", null, " × 8"], ["Row", "back"]),
    task("classic", ["Press", "shoulders", "30 × 8", "30 × 8"]),
  ]
  expect(countSets(tasks)).toBe(8)
  // Equal ones have the order of the list of the muscles.
  expect(plain(musclesText(musclesOf(tasks), i18n))).toBe(
    "Pectoraux 3, épaules 2, biceps 2"
  )
})

test("what was worked, by its exercises when no muscle is known", () => {
  const log = {
    muscles: [{ muscle: "chest", sets: 4 }],
    tasks: [{ exercises: [{ name: "Bench" }, { name: "Row" }] }],
  } as unknown as WorkoutLog
  expect(plain(workedText(log, i18n))).toBe("Pectoraux 4")
  expect(workedText({ ...log, muscles: [] }, i18n)).toBe("Bench, row")
})

test("the capsules follow the exercise with the most rounds", () => {
  expect(capsOfDone("classic", [{ sets: [1, 2, 3] }])).toHaveLength(3)
  const caps = capsOfDone("circuit", [{ sets: [1] }, { sets: [1, 2] }])
  expect(caps).toHaveLength(2)
})

test("a record says its method: a back-off set has its own", () => {
  const record = { exercise_id: "a", name: "Développé couché", reps: 8 }
  expect(
    recordName({ ...record, method: "back_off", weight_kg: 50 }, i18n)
  ).toBe("Développé couché, back-off")
})

test("a month holds the workouts that follow each other", () => {
  const logs = ["2026-12-24", "2026-12-01", "2026-11-30", "2025-11-30"].map(
    (done_on) => ({ done_on }) as WorkoutLog
  )
  expect(byMonth(logs).map(({ month, logs }) => [month, logs.length])).toEqual([
    ["2026-12", 2],
    ["2026-11", 1],
    ["2025-11", 1],
  ])
})
