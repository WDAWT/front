import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { weightText } from "./task"

// An exercise belongs to one member, and lives longer than the workouts that use it.

export type Exercise = components["schemas"]["ExerciseSummaryResponse"]
export type Muscle = components["schemas"]["Muscle"]
export type Named = components["schemas"]["ExerciseResponse"]
type LoggedSet = components["schemas"]["LoggedSetResponse"]

/** In the order to show them. */
export const MUSCLES = [
  "chest",
  "back",
  "shoulders",
  "traps",
  "biceps",
  "triceps",
  "forearms",
  "abs",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "other",
] as const satisfies Muscle[]

/** The words of the names, without their accents. The first line that matches wins. */
const MUSCLE_WORDS: [Muscle, string[]][] = [
  ["calves", ["mollet", "calf", "calves"]],
  [
    "hamstrings",
    ["leg curl", "ischio", "roumain", "romanian", "hamstring", "good morning"],
  ],
  [
    "glutes",
    ["hip thrust", "swing", "fente", "lunge", "fessier", "glute", "pont"],
  ],
  [
    "shoulders",
    [
      "militaire",
      "epaule",
      "lateral",
      "frontal",
      "shoulder",
      "face pull",
      "oiseau",
      "overhead",
      "arnold",
    ],
  ],
  ["quads", ["squat", "leg extension", "presse", "leg press", "quadri"]],
  ["triceps", ["triceps", "dips sur banc", "barre au front", "skull"]],
  ["forearms", ["avant bras", "poignet", "wrist", "forearm"]],
  ["biceps", ["curl", "biceps"]],
  ["traps", ["shrug", "trapeze"]],
  ["abs", ["gainage", "crunch", "abdo", "releve", "plank", "sit up"]],
  [
    "back",
    [
      "traction",
      "rowing",
      "tirage",
      "pull up",
      "pulldown",
      "souleve de terre",
      "deadlift",
      "pullover",
    ],
  ],
  [
    "chest",
    [
      "couche",
      "bench",
      "pompe",
      "push up",
      "ecarte",
      "pec",
      "dips",
      "incline",
      "decline",
      "fly",
    ],
  ],
]

/** The one that an exercise works, as far as its name says it. The member keeps the last word. */
export function guessMuscle(name: string): Muscle | undefined {
  const text = plainName(name)
  return MUSCLE_WORDS.find(([, words]) =>
    words.some((word) => text.includes(word))
  )?.[0]
}

/** To compare names: without their case, their accents and their punctuation. */
export function plainName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
}

/**
 * The exercise that has this name, or almost. The API only ignores the case, and is right when two
 * of them are that close.
 */
export function withName<Item extends { name: string }>(
  exercises: Item[],
  name: string
): Item | undefined {
  const typed = name.trim().toLowerCase()
  const plain = plainName(name)
  return (
    exercises.find((exercise) => exercise.name.toLowerCase() === typed) ??
    exercises.find(({ name }) => plain && plainName(name) === plain)
  )
}

/**
 * The same exercises, whose name has the muscle when another one of them all has the same name: an
 * exercise that was deleted, then created again for another muscle, is another exercise.
 */
export function withMuscles<Item extends Named>(
  exercises: Item[],
  all: Named[],
  { t }: I18n
): Item[] {
  return exercises.map((exercise) => {
    const { id, name, muscle } = exercise
    const isShared = all.some(
      (other) =>
        other.id !== id && other.name.toLowerCase() === name.toLowerCase()
    )
    if (!isShared || !muscle) return exercise
    const text = { name, muscle: t(`muscle.${muscle}`) }
    return { ...exercise, name: t("exercise.withMuscle", text) }
  })
}

/** Those whose name has every word, in any order. All of them without any word. */
export function searchByName<Item extends { name: string }>(
  items: Item[],
  query: string
): Item[] {
  const words = plainName(query).split(" ")
  return items.filter(({ name }) => {
    const plain = plainName(name)
    return words.every((word) => plain.includes(word))
  })
}

const MOST_SUGGESTIONS = 6

/**
 * What to offer while a name is typed, without those that the task already holds: the most often
 * done come first. Nothing once the only one left is what is typed.
 */
export function suggestionsFor(
  exercises: Exercise[],
  typed: string,
  others: string[]
): Exercise[] {
  const taken = others.map((name) => withName(exercises, name)?.id)
  const free = exercises.filter(({ id }) => !taken.includes(id))
  const found = searchByName(free, typed).sort(
    (a, b) => b.times_done - a.times_done
  )
  if (found.length === 1 && found[0].name === typed) return []
  return found.slice(0, MOST_SUGGESTIONS)
}

/** « 62,5 kg × 4 », or « 13 rép. » without a weight. */
export function setText({ weight_kg, reps }: LoggedSet, i18n: I18n): string {
  return weight_kg === null
    ? i18n.t("log.repsOf", { reps })
    : i18n.t("log.setOf", { weight: weightText(weight_kg, i18n), reps })
}
