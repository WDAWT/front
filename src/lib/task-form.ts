import type { ErrorKey } from "./errors"
import { guessMuscle, withName, type Muscle } from "./exercise"
import { numberField } from "./numbers"
import { move } from "./order"
import { parseAmount } from "./supplement-form"
import { isGroup, type Method, type Task } from "./task"

/** Written as people do. An empty weight means bodyweight, and an empty rest none. */
export type SetFields = { weight: string; reps: string; rest: string }
export type ExerciseFields = {
  name: string
  /** What was said of a new one. Until then, its name suggests it. */
  muscle?: Muscle | null
  sets: SetFields[]
}

/**
 * What the form holds. In a group, each exercise only has one set, without a rest: `rounds` says how
 * many times, and `rest` what comes after a round. Otherwise there is one exercise, and both wait.
 */
export type TaskFields = {
  method: Method
  exercises: ExerciseFields[]
  rounds: number
  rest: string
}

// The limits of the API (src/domain/model/workout.py).
export const MOST_SETS = 50
export const MOST_EXERCISES = 20
export const LEAST_EXERCISES = 2
export const MOST_REPS = 1000
const MOST_REST = 3600

/** How a new circuit starts. The API takes two exercises, but that is what a superset is for. */
const EXERCISES_OF_CIRCUIT = 3

const setOf = (reps: number, rest?: number): SetFields => ({
  weight: "",
  reps: `${reps}`,
  rest: rest === undefined ? "" : `${rest}`,
})

/** The sets of a new task. In a group, those of each exercise. */
const FIRST_SETS: Record<Method, SetFields[]> = {
  classic: Array.from({ length: 4 }, () => setOf(10, 90)),
  top_set: [setOf(5, 180), setOf(8, 120), setOf(8, 120), setOf(8, 120)],
  drop_set: [setOf(10, 0), setOf(10, 0), setOf(10, 90)],
  bi_set: [setOf(12)],
  superset: [setOf(12)],
  circuit: [setOf(15)],
}

export function newTask(method: Method): TaskFields {
  return {
    method,
    exercises: exercisesFor(method, []),
    rounds: 3,
    rest: method === "circuit" ? "60" : "90",
  }
}

export function taskFieldsOf(task: Task, language: string): TaskFields {
  const { method, rounds, rest_seconds: rest } = task
  const { rounds: firstRounds, rest: firstRest } = newTask(method)
  return {
    method,
    exercises: task.exercises.map(({ name, muscle, sets }) => ({
      name,
      muscle,
      sets: sets.map(({ weight_kg, reps, reps_max, rest_seconds }) => ({
        weight: weight_kg === null ? "" : numberField(weight_kg, language),
        reps: reps_max === null ? `${reps}` : `${reps}-${reps_max}`,
        rest: `${rest_seconds ?? ""}`,
      })),
    })),
    rounds: rounds ?? firstRounds,
    rest: rest === null ? firstRest : `${rest}`,
  }
}

/** What was typed stays, as far as the other method has a place for it. */
export function withMethod(fields: TaskFields, method: Method): TaskFields {
  if (method === fields.method) return fields
  const typed = fields.exercises.filter(
    ({ name, sets }) => name.trim() || sets.some(({ weight }) => weight.trim())
  )
  return { ...fields, method, exercises: exercisesFor(method, typed) }
}

function exercisesFor(
  method: Method,
  typed: ExerciseFields[]
): ExerciseFields[] {
  const first = FIRST_SETS[method]
  if (!isGroup(method)) {
    const { sets, ...exercise } = typed[0] ?? { name: "", sets: [] }
    if (sets.length > 1) return [{ ...exercise, sets }]
    return [{ ...exercise, sets: sets[0] ? spread(sets[0], method) : first }]
  }
  const isCircuit = method === "circuit"
  const kept = typed
    .slice(0, isCircuit ? MOST_EXERCISES : LEAST_EXERCISES)
    .map(({ sets, ...exercise }) => ({
      ...exercise,
      sets: [{ ...sets[0], rest: "" }],
    }))
  const least = isCircuit ? EXERCISES_OF_CIRCUIT : LEAST_EXERCISES
  const missing = Math.max(least - kept.length, 0)
  return [
    ...kept,
    ...Array.from({ length: missing }, () => ({ name: "", sets: first })),
  ]
}

/** The sets of a method, when there was only one: that of a group, or a classic one. */
function spread(typed: SetFields, method: Method): SetFields[] {
  const isTopSet = method === "top_set"
  return FIRST_SETS[method].map((set, index, { length }) => {
    // A drop set only rests at the end. A set of a group does not rest.
    const isResting = index === (isTopSet ? 0 : length - 1)
    return {
      weight: typed.weight,
      reps: isTopSet && index > 0 ? set.reps : typed.reps,
      rest: (isResting && typed.rest) || set.rest,
    }
  })
}

/** The sets, the back-off sets or the rounds: the number that the form shows, and changes. */
export function countOf({ method, exercises, rounds }: TaskFields): number {
  if (isGroup(method)) return rounds
  return exercises[0].sets.length - setsBefore(method)
}

export function countLimits(method: Method): { min: number; max: number } {
  return {
    min: method === "drop_set" ? 2 : 1,
    max: MOST_SETS - setsBefore(method),
  }
}

/** The top set is not one of those that are counted. */
const setsBefore = (method: Method) => (method === "top_set" ? 1 : 0)

/** One more set copies the last one. */
export function withCount(fields: TaskFields, count: number): TaskFields {
  if (isGroup(fields.method)) return { ...fields, rounds: count }
  const [{ sets, ...exercise }] = fields.exercises
  const length = count + setsBefore(fields.method)
  const last = sets.at(-1)!
  return {
    ...fields,
    exercises: [
      {
        ...exercise,
        sets: Array.from({ length }, (_, k) => sets[k] ?? last),
      },
    ],
  }
}

/**
 * Changes one field of a set.
 *
 * The first one fills the next ones, as long as they still say the same. For a top set, it is the
 * first back-off set. A drop set changes its weight each time, and only rests at the end: only the
 * number of times follows.
 */
export function withSet(
  fields: TaskFields,
  exerciseIndex: number,
  setIndex: number,
  field: keyof SetFields,
  value: string
): TaskFields {
  const { method, exercises } = fields
  const { sets } = exercises[exerciseIndex]
  const before = sets[setIndex][field]
  const isFollowed =
    setIndex === setsBefore(method) &&
    (method !== "drop_set" || field === "reps")
  return withExercise(fields, exerciseIndex, {
    sets: sets.map((set, index) =>
      index === setIndex ||
      (isFollowed && index > setIndex && set[field] === before)
        ? { ...set, [field]: value }
        : set
    ),
  })
}

export function withExercise(
  fields: TaskFields,
  index: number,
  changes: Partial<ExerciseFields>
): TaskFields {
  return {
    ...fields,
    exercises: fields.exercises.map((exercise, k) =>
      k === index ? { ...exercise, ...changes } : exercise
    ),
  }
}

/** Another name is another exercise: what was said of its muscle goes away. */
export const withNewName = (
  fields: TaskFields,
  index: number,
  name: string
): TaskFields => withExercise(fields, index, { name, muscle: undefined })

/** One more in a circuit, done as many times as the last one. */
export function withOneMore(fields: TaskFields): TaskFields {
  const { reps } = fields.exercises.at(-1)!.sets[0]
  const added = { name: "", sets: [{ weight: "", reps, rest: "" }] }
  return { ...fields, exercises: [...fields.exercises, added] }
}

export function withoutExercise(fields: TaskFields, index: number): TaskFields {
  return { ...fields, exercises: fields.exercises.toSpliced(index, 1) }
}

export function withMoved(
  fields: TaskFields,
  from: number,
  to: number
): TaskFields {
  return { ...fields, exercises: move(fields.exercises, from, to) }
}

// The rules of the API, to answer without waiting for it. Each function gives the message to show,
// or nothing.

export function weightError(text: string): ErrorKey | undefined {
  if (text.trim() && parseAmount(text) === undefined) {
    return "errors.invalid_weight"
  }
}

export function repsError(text: string): ErrorKey | undefined {
  const range = parseReps(text)
  if (!range) return "errors.reps_missing"
  if ((range.reps_max ?? range.reps) > MOST_REPS) return "errors.too_many_reps"
}

export function restError(text: string): ErrorKey | undefined {
  if (text.trim() && !((parseWhole(text) ?? Infinity) <= MOST_REST)) {
    return "errors.invalid_rest"
  }
}

export function isNameMissing({ name }: ExerciseFields): boolean {
  return !name.trim()
}

/** What is wrong in the lines, each thing once. */
export function lineErrors({
  method,
  exercises,
  rest,
}: TaskFields): ErrorKey[] {
  const sets = exercises.flatMap(({ sets }) => sets)
  const errors = [
    ...sets.map(({ weight }) => weightError(weight)),
    ...sets.map(({ reps }) => repsError(reps)),
    ...(isGroup(method) ? [rest] : sets.map(({ rest }) => rest)).map(restError),
  ]
  return [...new Set(errors)].filter((error) => error !== undefined)
}

export function isTaskValid(fields: TaskFields): boolean {
  return (
    !fields.exercises.some(isNameMissing) && lineErrors(fields).length === 0
  )
}

/** In a drop set, the rank of the first one that is not lighter than the one before. */
export function heavierSet(fields: TaskFields): number | undefined {
  if (fields.method !== "drop_set") return undefined
  const weights = fields.exercises[0].sets.map(({ weight }) =>
    parseAmount(weight)
  )
  const index = weights.findIndex((weight, k) => {
    const before = weights[k - 1]
    return weight !== undefined && before !== undefined && weight >= before
  })
  return index === -1 ? undefined : index + 1
}

type Known = { name: string; muscle: Muscle | null }

/** Those that the member does not have yet, once each, with the muscle to give them. */
export function newExercises(fields: TaskFields, known: Known[]): Known[] {
  const found: Known[] = []
  for (const exercise of fields.exercises) {
    const name = exercise.name.trim()
    if (!name || withName(known, name) || withName(found, name)) continue
    found.push({ name, muscle: muscleOf(exercise) })
  }
  return found
}

/** All those that have this name in the task. */
export function withMuscle(
  fields: TaskFields,
  name: string,
  muscle: Muscle | null
): TaskFields {
  return {
    ...fields,
    exercises: fields.exercises.map((exercise) =>
      withName([exercise], name) ? { ...exercise, muscle } : exercise
    ),
  }
}

const muscleOf = ({ name, muscle }: ExerciseFields) =>
  muscle === undefined ? (guessMuscle(name) ?? null) : muscle

/**
 * Once typed: « developpe couche » is the exercise of the member that is written with its accents,
 * and has its muscle. A new one gets its own.
 */
export function withKnown(fields: TaskFields, known: Known[]): TaskFields {
  return {
    ...fields,
    exercises: fields.exercises.map((exercise) => {
      const mine = withName(known, exercise.name)
      return {
        ...exercise,
        name: mine?.name ?? exercise.name,
        muscle: mine ? mine.muscle : muscleOf(exercise),
      }
    }),
  }
}

/** While a range is typed: a phone keypad has no dash, so what it has instead writes one. */
export function withDash(text: string): string {
  return text.replace(/[\s.,;/\u2013-]+/g, "-").replace(/^-/, "")
}

/**
 * The task that the fields hold.
 *
 * It also follows what is typed, before it is valid: `noName` stands for a missing name, and what
 * cannot be read counts as nothing.
 */
export function taskOf(fields: TaskFields, noName = ""): Task {
  const { method, rounds, rest } = fields
  const inGroup = isGroup(method)
  return {
    method,
    rounds: inGroup ? rounds : null,
    rest_seconds: inGroup ? (parseWhole(rest) ?? 0) : null,
    exercises: fields.exercises.map((exercise) => ({
      name: exercise.name.trim() || noName,
      muscle: exercise.muscle ?? null,
      sets: exercise.sets.map(({ weight, reps, rest }) => ({
        weight_kg: parseAmount(weight) ?? null,
        ...(parseReps(reps) ?? { reps: 0, reps_max: null }),
        rest_seconds: inGroup ? null : (parseWhole(rest) ?? 0),
      })),
    })),
  }
}

/** « 8 », or « 8-12 »: the second number is always larger. */
export function parseReps(
  text: string
): { reps: number; reps_max: number | null } | undefined {
  const [, least, most] = /^(\d{1,9})(?:-(\d{1,9}))?$/.exec(text.trim()) ?? []
  const reps = Number(least)
  if (!reps) return undefined
  if (most === undefined) return { reps, reps_max: null }
  return Number(most) > reps ? { reps, reps_max: Number(most) } : undefined
}

function parseWhole(text: string): number | undefined {
  return /^\d{1,9}$/.test(text.trim()) ? Number(text) : undefined
}
