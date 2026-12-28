import { afterAll, beforeAll, describe, expect, test } from "vitest"

import demo from "../../design/demo.json" with { type: "json" }
import fr from "@/locales/fr.json"
import {
  guessMuscle,
  MUSCLES,
  plainName,
  searchByName,
  withMuscles,
  setText,
  suggestionsFor,
  withName,
  type Exercise,
  type Muscle,
} from "./exercise"
import i18n, { type Language } from "./i18n"
import type { Task } from "./task"

const exercise = (name: string, times_done = 0): Exercise => ({
  id: name,
  name,
  muscle: null,
  workouts: [],
  times_done,
  last_done_on: null,
  best_set: null,
})
const names = (exercises: { name: string }[]) =>
  exercises.map(({ name }) => name)

test("every muscle has its name, in the order of the API", () => {
  expect(Object.keys(fr.muscle)).toEqual(expect.arrayContaining([...MUSCLES]))
})

describe("the muscle", () => {
  test.each<[string, Muscle | undefined]>([
    ["Développé couché", "chest"],
    ["développé COUCHÉ haltères", "chest"],
    ["Développé militaire", "shoulders"],
    ["Élévations latérales", "shoulders"],
    ["Leg curl", "hamstrings"],
    ["Curl haltères", "biceps"],
    ["Soulevé de terre", "back"],
    ["Soulevé de terre roumain", "hamstrings"],
    ["Dips sur banc", "triceps"],
    ["Dips", "chest"],
    ["Squat sauté", "quads"],
    ["Avant-bras à la barre", "forearms"],
    ["Pull-up", "back"],
    ["Relevés de jambes", "abs"],
    ["Mollets debout", "calves"],
    ["Zercher", undefined],
    ["", undefined],
  ])("of « %s » is %s", (name, muscle) => {
    expect(guessMuscle(name)).toBe(muscle)
  })

  test("of the demo is the one that its member kept", () => {
    const workouts = Object.values(demo.workouts).flat() as { tasks: Task[] }[]
    const tasks = workouts.flatMap((workout) => workout.tasks)
    const exercises = tasks.flatMap((task) => task.exercises)
    expect(exercises.length).toBeGreaterThan(10)
    for (const { name, muscle } of exercises) {
      if (muscle) expect([name, guessMuscle(name)]).toEqual([name, muscle])
    }
  })
})

describe("a name", () => {
  test("is compared without its case, its accents and its punctuation", () => {
    expect(plainName("  Élévations (latérales) ")).toBe("elevations laterales")
    // Another alphabet stays.
    expect(plainName("Приседания")).not.toBe("")
  })

  test("finds its exercise, and first the one that is written the same", () => {
    const all = [exercise("Développe"), exercise("Développé"), exercise("Dips")]
    expect(withName(all, " développé ")?.name).toBe("Développé")
    expect(withName(all, "developpe")?.name).toBe("Développe")
    expect(withName(all, "Curl")).toBeUndefined()
    // Nothing is left of these: they are not the same.
    expect(withName([exercise("+")], "?")).toBeUndefined()
    expect(withName([exercise("+")], "")).toBeUndefined()
  })

  test("is found by its words, in any order", () => {
    const all = [exercise("Développé couché"), exercise("Leg curl")]
    expect(names(searchByName(all, "couche dev"))).toEqual(["Développé couché"])
    expect(searchByName(all, "")).toHaveLength(2)
    expect(searchByName(all, "couché leg")).toEqual([])
  })
})

test("the muscle tells two exercises of the same name apart", async () => {
  await i18n.changeLanguage("fr")
  const back = { id: "1", name: "Tirage", muscle: "back" } as const
  const biceps = { id: "2", name: "tirage", muscle: "biceps" } as const
  const none = { id: "3", name: "Tirage", muscle: null }
  const squat = { id: "4", name: "Squat", muscle: "quads" } as const
  const all = [back, biceps, none, squat, back]
  const names = (exercises: typeof all, others = all) =>
    withMuscles(exercises, others, i18n).map(({ name }) => name)

  expect(names(all)).toEqual([
    "Tirage (Dos)",
    "tirage (Biceps)",
    "Tirage",
    "Squat",
    "Tirage (Dos)",
  ])
  expect(names([back], [back, back, squat])).toEqual(["Tirage"])
})

describe("the suggestions", () => {
  const all = [
    exercise("Curl", 1),
    exercise("Développé couché", 5),
    exercise("Développé militaire", 9),
    ...["A", "B", "C", "D", "E"].map((name) => exercise(name)),
  ]

  test("start with the most often done, six at most", () => {
    const found = names(suggestionsFor(all, "", []))
    expect(found).toHaveLength(6)
    expect(found.slice(0, 3)).toEqual([
      "Développé militaire",
      "Développé couché",
      "Curl",
    ])
  })

  test("then follow what is typed, in the same order", () => {
    expect(names(suggestionsFor(all, "dév", []))).toEqual([
      "Développé militaire",
      "Développé couché",
    ])
  })

  test("leave out what the task already holds, and what is typed", () => {
    expect(names(suggestionsFor(all, "dév", ["developpe couche"]))).toEqual([
      "Développé militaire",
    ])
    expect(suggestionsFor(all, "Développé militaire", [])).toEqual([])
    // It is not written the same: it can still be chosen.
    expect(suggestionsFor(all, "developpe militaire", [])).toHaveLength(1)
  })
})

describe("a set", () => {
  let before: string
  beforeAll(() => void (before = i18n.language))
  afterAll(() => i18n.changeLanguage(before))

  test.each<[Language, string, string]>([
    ["fr", "62,5 kg × 4", "13 rép."],
    ["en", "62.5 kg × 4", "13 reps"],
  ])("in %s is « %s » or « %s »", async (language, weight, reps) => {
    await i18n.changeLanguage(language)
    const text = (weight_kg: number | null, reps: number) =>
      setText({ weight_kg, reps }, i18n).replaceAll("\u00a0", " ")
    expect(text(62.5, 4)).toBe(weight)
    expect(text(null, 13)).toBe(reps)
  })
})
