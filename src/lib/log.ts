import type { i18n as I18n } from "i18next"

import type { Workout } from "@/api/members"
import type { components } from "@/api/schema"

import { MOST_REPS, parseReps, weightError } from "./task-form"
import type { ErrorKey } from "./errors"
import { MUSCLES, setText, type Muscle } from "./exercise"
import { numberField } from "./numbers"
import { parseAmount } from "./supplement-form"
import {
  capsOfSets,
  isGroup,
  repsText,
  weightText,
  type Cap,
  type Method,
} from "./task"
import { lowerFirst, shortList } from "./text"

// A validated workout is what was done on a day. The workout is only the programme it starts from,
// and never changes with it.

export type WorkoutLog = components["schemas"]["WorkoutLogResponse"]
export type LastPerformances = components["schemas"]["LastPerformancesResponse"]
export type Last = components["schemas"]["PerformanceResponse"]
type LiftMethod = components["schemas"]["LiftMethod"]
type LoggedSet = components["schemas"]["LoggedSetResponse"]
type NewLog = components["schemas"]["ValidateWorkoutRequest"]
type MuscleSets = components["schemas"]["MuscleSets"]
type PlannedSet = Workout["tasks"][number]["exercises"][number]["sets"][number]

/** Written as people do. An empty weight means bodyweight. */
export type DoneFields = {
  weight: string
  reps: string
  /** The set of the programme that it stands for, when it is known. */
  rank?: number
}
type DoneExercise = {
  exercise_id: string
  name: string
  muscle: Muscle | null
  /** What the programme says. A single set for all the rounds of a group. */
  plan: PlannedSet[]
  /** None when it was not done. */
  sets: DoneFields[]
}
/** What the form holds. It has the same exercises from its start to its end: only the sets change. */
export type LogTask = { method: Method; exercises: DoneExercise[] }

/** Of the API: a top set and its back-off sets are 50 at most, all together. */
export const MOST_DONE_SETS = 50

/**
 * As many sets as planned, filled in with the last time that this method was used. Without any, with
 * the programme, and the least of a range.
 */
export function logTasksOf(
  workout: Workout,
  last: LastPerformances,
  language: string
): LogTask[] {
  return workout.tasks.map(({ method, rounds, exercises }, task) => ({
    method,
    exercises: exercises.map(({ exercise_id, name, muscle, sets }, index) => {
      const before = lastOf(last, task, index, exercise_id)
      const done = before?.method === method ? before.sets : []
      // A heavy set alone says nothing about the back-off sets.
      const latest =
        method === "top_set" && done.length < 2 ? undefined : done.at(-1)
      const planned = isGroup(method)
        ? Array.from({ length: rounds ?? 1 }, () => sets[0])
        : sets
      return {
        exercise_id,
        name,
        muscle,
        plan: sets,
        sets: planned.map((set, k) => ({
          ...fieldsOf(done[k] ?? latest ?? set, language),
          rank: isGroup(method) ? 0 : k,
        })),
      }
    }),
  }))
}

/** Whether some fields start from a last time, and not from the programme. */
export const hasLast = (workout: Workout, last: LastPerformances): boolean =>
  workout.tasks.some(({ method, exercises }, task) =>
    exercises.some(
      ({ exercise_id }, index) =>
        lastOf(last, task, index, exercise_id)?.method === method
    )
  )

/** The last time that the exercise at this place was done, if it is still the same one. */
export function lastOf(
  last: LastPerformances | undefined,
  task: number,
  exercise: number,
  exerciseId: string
): Last | null {
  const found = last?.tasks[task]?.exercises[exercise]
  return found?.exercise_id === exerciseId ? found.last : null
}

/** To correct it: what was written that day. The workout is gone once it is deleted. */
export function logTasksFrom(
  log: WorkoutLog,
  workout: Workout | undefined,
  language: string
): LogTask[] {
  return log.tasks.map(({ method, exercises }, task) => ({
    method,
    exercises: exercises.map(({ exercise_id, name, muscle, sets }) => {
      const plan = planOf(log, workout, task, exercise_id)
      return {
        exercise_id,
        name,
        muscle,
        plan,
        sets: sets.map((set, k) => ({
          ...fieldsOf(set, language),
          rank: isGroup(method) ? 0 : rankOf(plan, k, sets.length),
        })),
      }
    }),
  }))
}

/**
 * What the programme says for this exercise. Nobody wrote which tasks were not done: with fewer of
 * them that day, nothing says which one it was.
 */
function planOf(
  log: WorkoutLog,
  workout: Workout | undefined,
  task: number,
  exerciseId: string
): PlannedSet[] {
  const { method } = log.tasks[task]
  const same = <
    Item extends Workout["tasks"][number] | WorkoutLog["tasks"][number],
  >(
    tasks: Item[]
  ) =>
    tasks.filter(
      (other) =>
        other.method === method &&
        other.exercises.some(({ exercise_id }) => exercise_id === exerciseId)
    )
  const done = same(log.tasks)
  const planned = same(workout?.tasks ?? [])
  if (planned.length !== done.length) return []
  return (
    planned[done.indexOf(log.tasks[task])].exercises.find(
      ({ exercise_id }) => exercise_id === exerciseId
    )?.sets ?? []
  )
}

/** Nor which sets were not: it is only known when those that it could be are the same. */
function rankOf(
  plan: PlannedSet[],
  index: number,
  count: number
): number | undefined {
  const could = plan
    .slice(index, index + Math.max(plan.length - count, 0) + 1)
    .map(({ weight_kg, reps, reps_max }) => `${weight_kg} ${reps} ${reps_max}`)
  return new Set(could).size === 1 ? index : undefined
}

const fieldsOf = (
  { weight_kg, reps }: Pick<LoggedSet, "weight_kg" | "reps">,
  language: string
): DoneFields => ({
  weight: weight_kg === null ? "" : numberField(weight_kg, language),
  reps: `${reps}`,
})

/** What the programme says for a set, even when others were removed before it. */
export const plannedSet = (
  { plan }: Pick<DoneExercise, "plan">,
  { rank }: DoneFields
): PlannedSet | undefined => (rank === undefined ? undefined : plan[rank])

/** « 30 kg × 8-12 », or « 12 rép. » without a weight. */
export function plannedText(set: PlannedSet, i18n: I18n): string {
  const reps = repsText(set, i18n)
  return set.weight_kg === null
    ? i18n.t("log.repsOf", { reps })
    : i18n.t("log.setOf", { weight: weightText(set.weight_kg, i18n), reps })
}

/** « 62,5 kg × 4, 50 kg × 8, 50 kg × 7 »: each one once. */
export function lastText({ sets }: Last, i18n: I18n): string {
  return [...new Set(sets.map((set) => setText(set, i18n)))].join(", ")
}

/** « Top set », « Back-off 2 », « Tour 3 » or « Série 1 ». */
export function doneSetName(
  method: Method,
  index: number,
  { t }: I18n,
  isRound = isGroup(method)
): string {
  if (method === "top_set") {
    return index === 0
      ? t("task.topSet")
      : t("task.backOff", { rank: `${index}` })
  }
  return isRound
    ? t("log.roundRank", { rank: index + 1 })
    : t("task.setRank", { rank: index + 1 })
}

/** The capsules of what was done: in a group, as many as the most rounds of one exercise. */
export function capsOfDone(
  method: Method,
  exercises: { sets: unknown[] }[]
): Cap[] {
  return capsOfSets({
    method,
    exercises: exercises.length,
    sets: Math.max(...exercises.map(({ sets }) => sets.length)),
  })
}

export function doneName(exercises: { name: string }[]): string {
  return exercises.map(({ name }) => name).join(" + ")
}

/** Of one exercise, at its place. */
function withSets(
  tasks: LogTask[],
  task: number,
  exercise: number,
  change: (sets: DoneFields[]) => DoneFields[]
): LogTask[] {
  const { method, exercises } = tasks[task]
  const { sets, ...others } = exercises[exercise]
  return tasks.with(task, {
    method,
    exercises: exercises.with(exercise, { ...others, sets: change(sets) }),
  })
}

/**
 * Changes one field of a set. The first one fills the next ones, as long as they still say the same:
 * the same rule as in the form of a task.
 */
export function withDone(
  tasks: LogTask[],
  task: number,
  exercise: number,
  index: number,
  field: "weight" | "reps",
  value: string
): LogTask[] {
  const { method } = tasks[task]
  const first = method === "top_set" ? 1 : 0
  const isFollowed =
    index === first && !(method === "drop_set" && field === "weight")
  return withSets(tasks, task, exercise, (sets) =>
    sets.map((set, k) =>
      k === index ||
      (isFollowed && k > index && set[field] === sets[index][field])
        ? { ...set, [field]: value }
        : set
    )
  )
}

/** One more copies the last one, and stands for the next one of the programme. */
export function withOneMoreSet(
  tasks: LogTask[],
  task: number,
  exercise: number
): LogTask[] {
  const step = isGroup(tasks[task].method) ? 0 : 1
  return withSets(tasks, task, exercise, (sets) => {
    const last = sets.at(-1)
    if (!last) return [{ weight: "", reps: "", rank: 0 }]
    const rank = last.rank === undefined ? undefined : last.rank + step
    return [...sets, { ...last, rank }]
  })
}

/**
 * It was not done. Without their heavy set, the back-off sets are classic ones: the first of them
 * would be taken for a top set, in the records and in the curves too.
 */
export function withoutSet(
  tasks: LogTask[],
  task: number,
  exercise: number,
  index: number
): LogTask[] {
  const less = withSets(tasks, task, exercise, (sets) =>
    sets.toSpliced(index, 1)
  )
  const { method, exercises } = less[task]
  return method === "top_set" && index === 0 && exercises[0].sets.length > 0
    ? less.with(task, { method: "classic", exercises })
    : less
}

const setsOf = (tasks: LogTask[]) =>
  tasks.flatMap(({ exercises }) => exercises.flatMap(({ sets }) => sets))

/** Never a range: it is what was really done. */
export function doneRepsError(text: string): ErrorKey | undefined {
  const reps = parseReps(text)
  if (!reps || reps.reps_max !== null) return "errors.invalid_reps"
  if (reps.reps > MOST_REPS) return "errors.too_many_reps"
}

/** What is wrong in the sets, each thing once. */
export function logErrors(tasks: LogTask[]): ErrorKey[] {
  const sets = setsOf(tasks)
  if (sets.length === 0) return ["errors.empty_workout_log"]
  const errors = [
    ...sets.map(({ weight }) => weightError(weight)),
    ...sets.map(({ reps }) => doneRepsError(reps)),
  ]
  return [...new Set(errors)].filter((error) => error !== undefined)
}

/** The first day of the API. */
const FIRST_DAY = "2000-01-01"

export function dayError(
  day: string,
  today: string
): "errors.future_workout" | undefined {
  // An empty field, or one that is not a date, is before all of them.
  if (day < FIRST_DAY || day > today) return "errors.future_workout"
}

/** What the API receives, without what was not done. The fields are valid. */
export function doneTasks(tasks: LogTask[]): NewLog["tasks"] {
  return tasks
    .map(({ method, exercises }) => ({
      method,
      exercises: exercises
        .filter(({ sets }) => sets.length > 0)
        .map(({ exercise_id, sets }) => ({
          exercise_id,
          sets: sets.map(({ weight, reps }) => ({
            weight_kg: parseAmount(weight) ?? null,
            reps: Number(reps),
          })),
        })),
    }))
    .filter(({ exercises }) => exercises.length > 0)
}

export const countSets = (tasks: LogTask[]) => setsOf(tasks).length

/** The sets of each muscle, from the most to the least, as the API counts them. */
export function musclesOf(tasks: LogTask[]): MuscleSets[] {
  const counts = new Map<Muscle, number>()
  for (const { muscle, sets } of tasks.flatMap(({ exercises }) => exercises)) {
    if (muscle && sets.length > 0) {
      counts.set(muscle, (counts.get(muscle) ?? 0) + sets.length)
    }
  }
  return [...counts]
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort(
      (a, b) =>
        b.sets - a.sets || MUSCLES.indexOf(a.muscle) - MUSCLES.indexOf(b.muscle)
    )
}

/** « Épaules 10, pectoraux 7, triceps 6 » */
export function musclesText(muscles: MuscleSets[], { t }: I18n): string {
  return muscles
    .map(({ muscle, sets }) =>
      t("log.muscleCount", { muscle: t(`muscle.${muscle}`), count: sets })
    )
    .map((text, index) => (index === 0 ? text : lowerFirst(text)))
    .join(", ")
}

/** What was worked: the muscles or, when none is known, the exercises. */
export function workedText(log: WorkoutLog, i18n: I18n): string {
  if (log.muscles.length > 0) return musclesText(log.muscles, i18n)
  return shortList(
    log.tasks.flatMap(({ exercises }) => exercises.map(({ name }) => name))
  )
}

/** The ones of each month, for a list that goes from the newest to the oldest. */
export function byMonth(
  logs: WorkoutLog[]
): { month: string; logs: WorkoutLog[] }[] {
  const months: { month: string; logs: WorkoutLog[] }[] = []
  for (const log of logs) {
    const month = log.done_on.slice(0, 7)
    const last = months.at(-1)
    if (last?.month === month) last.logs.push(log)
    else months.push({ month, logs: [log] })
  }
  return months
}

/** « Top set », « Back-off » or « Classique »: a heavy set and its back-off sets are two methods. */
export function liftName(method: LiftMethod, { t }: I18n): string {
  if (method === "top_set") return t("chart.topSet")
  if (method === "back_off") return t("chart.backOff")
  return t(`task.${method}`)
}

/** « Développé couché, back-off » */
export function recordName(
  { name, method }: WorkoutLog["records"][number],
  i18n: I18n
): string {
  return i18n.t("log.recordOf", {
    exercise: name,
    method: lowerFirst(liftName(method, i18n)),
  })
}
