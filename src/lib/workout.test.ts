import { afterAll, beforeAll, expect, test } from "vitest"

import type { components } from "@/api/schema"

import demo from "../../design/demo.json" with { type: "json" }
import i18n, { type Language } from "./i18n"
import { exerciseCount, exercisesText, taskCount, usedInText } from "./workout"
import { workoutFieldsOf, workoutOf, workoutProblem } from "./workout-form"

const [PUSH, LEGS] = demo.workouts[
  demo.me.id as keyof typeof demo.workouts
] as components["schemas"]["WorkoutResponse"][]
const DAYS = demo.dietDays[
  demo.me.id as keyof typeof demo.dietDays
] as components["schemas"]["DietDayResponse"][]

let before: string
beforeAll(() => void (before = i18n.language))
afterAll(() => i18n.changeLanguage(before))

test.each<[Language, string, string, string]>([
  ["fr", "5\u00a0tâches", "8\u00a0exercices", "1\u00a0tâche"],
  ["en", "5\u00a0tasks", "8\u00a0exercises", "1\u00a0task"],
])(
  "in %s, counts « %s » and « %s »",
  async (language, tasks, exercises, one) => {
    await i18n.changeLanguage(language)

    expect(taskCount(PUSH.tasks, i18n)).toBe(tasks)
    expect(exerciseCount(PUSH.tasks, i18n)).toBe(exercises)
    expect(taskCount([PUSH.tasks[0]], i18n)).toBe(one)
  }
)

test("the exercises are one list", () => {
  expect(exercisesText(LEGS)).toBe(
    "Squat, soulevé de terre roumain, leg extension, leg curl, mollets debout"
  )
})

test("names the days that hold a workout, with its time", async () => {
  await i18n.changeLanguage("fr")
  const [day] = DAYS

  expect(usedInText([day], i18n)).toBe(
    "Dans 1 journée\u00a0: Journée ON Push, à 18:00"
  )
  const other = {
    name: "Samedi",
    workout: { time: "10:00", workout: PUSH },
  }
  expect(usedInText([day, other], i18n)).toBe(
    "Dans 2 journées\u00a0: Journée ON Push, à 18:00\u00a0; Samedi, à 10:00"
  )
})

test("a workout goes to the form and back to the API", () => {
  expect(workoutFieldsOf(undefined)).toEqual({
    name: "",
    description: "",
    tasks: [],
  })
  expect(workoutOf(workoutFieldsOf(PUSH))).toEqual({
    name: PUSH.name,
    description: PUSH.description,
    // The API finds each exercise by its name.
    tasks: PUSH.tasks.map((task) => ({
      ...task,
      exercises: task.exercises.map(({ name, muscle, sets }) => ({
        name,
        muscle,
        sets,
      })),
    })),
  })
  expect(
    workoutOf({ name: " Push ", description: " ", tasks: PUSH.tasks })
  ).toMatchObject({ name: "Push", description: null })
})

test("a workout needs a task", () => {
  expect(workoutProblem({ tasks: [] })).toBe("errors.empty_workout")
  expect(workoutProblem(PUSH)).toBeUndefined()
})
