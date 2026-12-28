import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { formatNumber } from "./numbers"
import { shortList } from "./text"

// A task is what a workout is made of: one exercise and its sets, or several exercises that follow
// each other. Its words and its capsules are the same everywhere.

/** In a form, the exercises have a name before they have an identifier. */
export type Task = Omit<components["schemas"]["TaskResponse"], "exercises"> & {
  exercises: Omit<
    components["schemas"]["PlannedExerciseResponse"],
    "exercise_id"
  >[]
}
export type Method = components["schemas"]["TrainingMethod"]
type TrainingSet = components["schemas"]["SetResponse"]

export const METHODS = [
  "classic",
  "top_set",
  "drop_set",
  "bi_set",
  "superset",
  "circuit",
] as const satisfies Method[]

/**
 * Its exercises follow each other, and the rest comes after a round. Otherwise, there is one
 * exercise, and each set has its rest.
 */
export function isGroup(method: Method): boolean {
  return method === "bi_set" || method === "superset" || method === "circuit"
}

/** One capsule: a set or a round. Its height is in percent. */
export type Cap = { height: number; isSoft: boolean; parts: number }

const MOST_CAPS = 12
const MOST_PARTS = 5
const FULL = 100
const BACK_OFF = 68
const END_OF_DROP = 40

type Drawn = { method: Method; exercises: number; sets: number }

/** The capsules of a task: one for each set or round, cut in as many parts as there are exercises. */
export function capsOf({ method, rounds, exercises }: Task): Cap[] {
  return capsOfSets({
    method,
    exercises: exercises.length,
    sets: rounds ?? exercises[0]?.sets.length ?? 0,
  })
}

/** What stands for a method, while there is no task yet. */
export function capsOfMethod(method: Method): Cap[] {
  return capsOfSets({
    method,
    exercises: method === "circuit" ? 4 : 2,
    sets: 4,
  })
}

/** With the numbers of exercises and of sets, or of rounds. */
export function capsOfSets({ method, exercises, sets }: Drawn): Cap[] {
  const count = Math.min(sets, MOST_CAPS)
  const step = (FULL - END_OF_DROP) / Math.max(count - 1, 1)
  return Array.from({ length: count }, (_, index) => {
    const isSoft = method === "top_set" && index > 0
    const height = isSoft
      ? BACK_OFF
      : method === "drop_set"
        ? Math.round(FULL - step * index)
        : FULL
    const parts = isGroup(method) ? Math.min(exercises, MOST_PARTS) : 1
    return { height, isSoft, parts }
  })
}

/** « Curl + Dips », or the list of a circuit. */
export function taskName({ method, exercises }: Task): string {
  const names = exercises.map(({ name }) => name)
  return method === "circuit" ? shortList(names) : names.join(" + ")
}

/** « 4 × 10 à 30 kg, repos 1 min 30 », under its name. */
export function taskLine(task: Task, i18n: I18n): string {
  const { method, rest_seconds: rest, exercises } = task
  if (isGroup(method)) {
    return withRest(roundsText(task, i18n), rest, i18n)
  }
  const sets = exercises[0].sets
  if (method === "top_set") {
    const [first, ...others] = sets
    return i18n.t("task.then", {
      first: setsText([first], i18n),
      others: setsText(others, i18n),
    })
  }
  const text = setsText(sets, i18n)
  return isSame(sets, (set) => set.rest_seconds ?? 0)
    ? withRest(text, sets[0].rest_seconds, i18n)
    : text
}

/** « 4 × 10 », « 3 séries » or « 3 tours », on a card. */
export function taskShort(task: Task, i18n: I18n): string {
  const { method, exercises } = task
  if (isGroup(method)) return roundsText(task, i18n)
  const { sets } = exercises[0]
  return method === "top_set" ? `1 + ${sets.length - 1}` : countText(sets, i18n)
}

/** In its sheet: the exercise, or « 3 séries, repos 1 min 30 après les deux ». */
export function taskHead(task: Task, i18n: I18n): string {
  const { method, rest_seconds: rest, exercises } = task
  if (!isGroup(method)) return exercises[0].name
  const what = roundsText(task, i18n)
  if (!rest) return withRest(what, rest, i18n)
  return i18n.t(
    method === "circuit" ? "task.withRestAfterRound" : "task.withRestAfterBoth",
    { what, rest: restText(rest, i18n) }
  )
}

/** The same set, once or several times in a row. */
export type SetRow = { name: string; isTop: boolean; set: TrainingSet }

/** The table of a task that has one exercise: « 1 à 4 », « Top set », « Back-off 1 à 3 ». */
export function setRows({ method, exercises }: Task, { t }: I18n): SetRow[] {
  const isTopSet = method === "top_set"
  const rows: { from: number; to: number; set: TrainingSet }[] = []
  exercises[0].sets.forEach((set, index) => {
    const last = rows.at(-1)
    const isAfterTop = isTopSet && index === 1
    if (last && !isAfterTop && areSame(last.set, set)) last.to = index
    else rows.push({ from: index, to: index, set })
  })
  return rows.map(({ from, to, set }) => {
    const isTop = isTopSet && from === 0
    // The back-off sets have their own ranks.
    const first = isTopSet ? from : from + 1
    const last = isTopSet ? to : to + 1
    const rank =
      first === last ? `${first}` : t("task.ranks", { from: first, to: last })
    return {
      name: isTop
        ? t("task.topSet")
        : isTopSet
          ? t("task.backOff", { rank })
          : rank,
      isTop,
      set,
    }
  })
}

/** « 42,5 kg », or « Poids du corps ». */
export function weightText(
  weight: number | null,
  { t, language }: I18n
): string {
  return weight === null
    ? t("task.bodyweight")
    : t("task.kilograms", { value: formatNumber(weight, language) })
}

/** « 45 s », « 1 min » or « 1 min 30 ». */
export function restText(rest: number, { t }: I18n): string {
  const minutes = Math.floor(rest / 60)
  const seconds = rest % 60
  if (minutes === 0) return t("task.seconds", { seconds })
  if (seconds === 0) return t("task.minutes", { minutes })
  return t("task.minutesSeconds", {
    minutes,
    seconds: String(seconds).padStart(2, "0"),
  })
}

/** « 4 × 10 à 30 kg », or « 3 séries, de 25 à 15 kg » when they are not the same. */
function setsText(sets: TrainingSet[], i18n: I18n): string {
  const { t, language } = i18n
  const what = countText(sets, i18n)
  const weights = sets.map(({ weight_kg }) => weight_kg)
  if (weights.every((weight) => weight === null)) {
    return t("task.atBodyweight", { what })
  }
  if (isSame(weights, (weight) => weight)) {
    return t("task.atWeight", { what, weight: weightText(weights[0], i18n) })
  }
  const [from, to] = rangeOf(weights)
  // One of them is at bodyweight: the table says which one.
  if (from === null || to === null) return what
  return t("task.fromTo", {
    what,
    from: formatNumber(from, language),
    to: weightText(to, i18n),
  })
}

/** From the first to the last. When they go up and down, from the lowest to the highest. */
function rangeOf(weights: (number | null)[]): (number | null)[] {
  if (weights.includes(null)) return [null, null]
  const values = weights as number[]
  const isGoingDown = values.every((value, k) => !k || value <= values[k - 1])
  const isGoingUp = values.every((value, k) => !k || value >= values[k - 1])
  return isGoingDown || isGoingUp
    ? [values[0], values.at(-1)!]
    : [Math.min(...values), Math.max(...values)]
}

/** « 4 × 10 », or « 3 séries » when they do not have the same number of times. */
function countText(sets: TrainingSet[], i18n: I18n): string {
  const { t } = i18n
  const count = sets.length
  return isSame(sets, (set) => repsText(set, i18n))
    ? t("task.setsOf", { sets: count, reps: repsText(sets[0], i18n) })
    : t("task.setCount", { count })
}

/** « 10 », or « 8-12 » for a range. */
export function repsText(
  { reps, reps_max }: Pick<TrainingSet, "reps" | "reps_max">,
  { t }: I18n
): string {
  return reps_max === null
    ? `${reps}`
    : t("task.range", { from: reps, to: reps_max })
}

/** « 3 séries » of a bi-set, or « 3 tours » of a circuit. */
function roundsText({ method, rounds }: Task, { t }: I18n): string {
  const count = rounds ?? 0
  return method === "circuit"
    ? t("task.roundCount", { count })
    : t("task.setCount", { count })
}

function withRest(what: string, rest: number | null, i18n: I18n): string {
  return rest
    ? i18n.t("task.withRest", { what, rest: restText(rest, i18n) })
    : i18n.t("task.withoutRest", { what })
}

function areSame(one: TrainingSet, other: TrainingSet): boolean {
  return (
    one.weight_kg === other.weight_kg &&
    one.reps === other.reps &&
    one.reps_max === other.reps_max &&
    (one.rest_seconds ?? 0) === (other.rest_seconds ?? 0)
  )
}

function isSame<Item>(items: Item[], of: (item: Item) => unknown): boolean {
  return items.every((item) => of(item) === of(items[0]))
}
