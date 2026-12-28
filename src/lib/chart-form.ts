import {
  addsUp,
  colorsOf,
  settingsOf,
  unitOf,
  type Chart,
  type ChartData,
  type Color,
  type Curve,
  type Indicator,
} from "./chart"
import type { ErrorKey } from "./errors"
import type { Exercise, Muscle } from "./exercise"
import { MUSCLES, searchByName } from "./exercise"
import { numberField, parseNumber } from "./numbers"

// The form of a chart. What it holds is a chart too: only its goal is as it was typed.

export type ChartFields = Omit<Chart, "id" | "data" | "goal"> & { goal: string }

export const TEMPLATES = [
  "methods",
  "compare",
  "two",
  "volume",
  "often",
  "free",
] as const
export type Template = (typeof TEMPLATES)[number]

/** « Partir de zéro » */
export const BLANK: ChartFields = {
  name: null,
  exercises: [],
  muscles: [],
  methods: [],
  workouts: [],
  indicators: ["heaviest_weight"],
  split: null,
  form: null,
  by: null,
  unit: "real",
  period: null,
  goal: "",
  points: true,
  trend: false,
  zero: false,
  colors: {},
}

/** What a template starts with: the exercises that the member does the most. */
export function fieldsOfTemplate(
  template: Template,
  exercises: Exercise[]
): ChartFields {
  const known = exercises
    .filter(({ best_set }) => best_set?.weight_kg)
    .sort((a, b) => b.times_done - a.times_done)
  const [first, ...others] = known
  // One workout is not enough to compare.
  const heavy = others
    .filter(({ times_done }) => times_done > 3)
    .sort((a, b) => b.best_set!.weight_kg! - a.best_set!.weight_kg!)

  switch (template) {
    case "methods":
      return { ...BLANK, exercises: chosen(first) }
    case "compare":
      return {
        ...BLANK,
        exercises: chosen(first, ...heavy.slice(0, 2)),
        indicators: ["estimated_strength"],
        split: "exercise",
        unit: "percent",
        by: "week",
      }
    case "two":
      return {
        ...BLANK,
        muscles: [first?.muscle ?? "chest"],
        indicators: ["volume", "intensity"],
      }
    case "volume":
      return { ...BLANK, indicators: ["volume"], form: "week" }
    case "often":
      return { ...BLANK, indicators: ["workouts"], form: "bar" }
    case "free":
      return BLANK
  }
}

const chosen = (...exercises: (Exercise | undefined)[]) =>
  exercises
    .filter((exercise) => exercise !== undefined)
    .map(({ id, name, muscle }) => ({ id, name, muscle }))

export const fieldsOfChart = (
  { goal, ...chart }: Chart,
  language: string
): ChartFields => ({
  ...chart,
  goal: goal === null ? "" : numberField(goal, language),
})

/** What the API saves. */
export const chartOf = (fields: ChartFields) => ({
  ...settingsOf(drawnOf(fields)),
  name: fields.name?.trim() || null,
})

/** The same chart, with its goal as a number. Nothing for one that says nothing. */
export const drawnOf = (fields: ChartFields) => ({
  ...fields,
  goal: parseNumber(fields.goal) || null,
})

/** The settings that change the numbers. The others only change how they look. */
export type Question = Pick<
  ChartFields,
  | "exercises"
  | "muscles"
  | "methods"
  | "workouts"
  | "indicators"
  | "split"
  | "form"
  | "by"
  | "period"
>

export const questionOf = ({
  exercises,
  muscles,
  methods,
  workouts,
  indicators,
  split,
  form,
  by,
  period,
}: Question): Question => ({
  exercises,
  muscles,
  methods,
  workouts,
  indicators,
  split,
  form,
  by,
  period,
})

/** Without the methods and the workouts that these exercises never had: their buttons are gone. */
export function withoutGone(
  fields: ChartFields,
  data: Pick<ChartData, "methods" | "workouts"> | undefined
): ChartFields {
  if (!data) return fields
  const names = data.workouts.map(({ name }) => name)
  return {
    ...fields,
    methods: fields.methods.filter((method) => data.methods.includes(method)),
    workouts: fields.workouts.filter((name) => names.includes(name)),
  }
}

/** An exercise, or every exercise of a muscle. */
export type Choice =
  | { id: string; exercise: Exercise; muscle?: undefined }
  | { id: Muscle; exercise?: undefined; muscle: Muscle }

/** As many as the API takes. */
export const MOST_EXERCISES = 20

/**
 * What the search offers: what was done at least once, without what is already chosen. The muscles
 * come first when their exercises add up.
 */
export function choicesFor(
  query: string,
  { exercises: taken, muscles, indicators }: ChartFields,
  exercises: Exercise[],
  nameOf: (muscle: Muscle) => string
): Choice[] {
  const done = exercises.filter(({ times_done }) => times_done > 0)
  const isFull = taken.length >= MOST_EXERCISES
  const free = done.filter(({ id }) => !taken.some((other) => other.id === id))
  const foundExercises = searchByName(isFull ? [] : free, query)
    .sort((a, b) => b.times_done - a.times_done)
    .map((exercise) => ({ id: exercise.id, exercise }))
  const foundMuscles = searchByName(
    MUSCLES.filter(
      (muscle) =>
        !muscles.includes(muscle) &&
        done.some((exercise) => exercise.muscle === muscle)
    ).map((muscle) => ({ id: muscle, muscle, name: nameOf(muscle) })),
    query
  ).map(({ id, muscle }) => ({ id, muscle }))
  return addsUp(indicators)
    ? [...foundMuscles, ...foundExercises]
    : [...foundExercises, ...foundMuscles]
}

export function withChoice(fields: ChartFields, choice: Choice): ChartFields {
  const { exercises, muscles } = fields
  return choice.exercise
    ? withWho(fields, {
        exercises: [...exercises, ...chosen(choice.exercise)],
        muscles,
      })
    : withWho(fields, { exercises, muscles: [...muscles, choice.muscle] })
}

/** By the identifier of an exercise, or by the one of a muscle. */
export function withoutChoice(fields: ChartFields, id: string): ChartFields {
  return withWho(fields, {
    exercises: fields.exercises.filter((exercise) => exercise.id !== id),
    muscles: fields.muscles.filter((muscle) => muscle !== id),
  })
}

/** « One curve per muscle » says nothing about one exercise: these two are only for a while. */
const withWho = (
  fields: ChartFields,
  who: Pick<ChartFields, "exercises" | "muscles">
): ChartFields => ({
  ...fields,
  ...who,
  split:
    fields.split === "all" || fields.split === "muscle" ? null : fields.split,
})

/** One or two. The third one takes the place of the second, and the last one stays. */
export function withIndicator(
  indicators: Indicator[],
  picked: Indicator
): Indicator[] {
  if (indicators.includes(picked)) {
    return indicators.length > 1
      ? indicators.filter((name) => name !== picked)
      : indicators
  }
  return [indicators[0], picked]
}

/** A goal in kg says nothing about sets: it goes away with its unit. */
export function withPicked(
  { indicators, goal }: Pick<ChartFields, "indicators" | "goal">,
  picked: Indicator
): Pick<ChartFields, "indicators" | "goal"> {
  const next = withIndicator(indicators, picked)
  const isSame = unitOf(next[0]) === unitOf(indicators[0])
  return { indicators: next, goal: isSame ? goal : "" }
}

/** One more, or one less. With all of them, it is the same as none: the new ones come too. */
export function toggled<Value>(
  chosen: Value[],
  picked: Value,
  all: Value[]
): Value[] {
  const next = chosen.includes(picked)
    ? chosen.filter((value) => value !== picked)
    : [...chosen, picked]
  return next.length === all.length ? [] : next
}

type Colors = ChartFields["colors"]

/** The API keeps so many of them. */
const MOST_COLORS = 100

/** Each curve keeps the colour that it has on the screen, even when others come and go. */
export function withColors(own: Colors, curves: Pick<Curve, "key">[]): Colors {
  const colors = colorsOf(curves, own)
  const shown = curves.map(({ key }, index) => [key, colors[index]] as const)
  const others = Object.entries(own).filter(
    ([key]) => !curves.some((curve) => curve.key === key)
  )
  return Object.fromEntries([...shown, ...others].slice(0, MOST_COLORS))
}

/** Two curves never share one: they swap. */
export function painted(
  own: Colors,
  curves: Pick<Curve, "key">[],
  key: string,
  color: Color
): Colors {
  const colors = withColors(own, curves)
  const other = curves.find((curve) => colors[curve.key] === color)
  return {
    ...colors,
    ...(other && { [other.key]: colors[key] }),
    [key]: color,
  }
}

/** 100 kg at the squat and 8 kg at the curl make nothing: these need an exercise, or a muscle. */
export const needsChoice = ({
  exercises,
  muscles,
  indicators,
}: Pick<ChartFields, "exercises" | "muscles" | "indicators">) =>
  exercises.length === 0 && muscles.length === 0 && !addsUp(indicators)

/** A change in % has none. The bars of a week never show a change. */
export const canHaveGoal = (
  { unit }: Pick<ChartFields, "unit">,
  form: ChartData["form"] | undefined
) => unit === "real" || form === "week"

/** Optional, and above 0. */
export const goalError = ({
  goal,
}: Pick<ChartFields, "goal">): ErrorKey | undefined =>
  goal.trim() && !parseNumber(goal) ? "errors.invalid_goal" : undefined
