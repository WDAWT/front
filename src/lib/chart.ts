import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { addDays, chartDay, dayName, monthName, shortDate } from "./dates"
import { withMuscles, type Named } from "./exercise"
import { liftName } from "./log"
import { formatNumber } from "./numbers"
import { weightText } from "./task"
import { listText, lowerFirst, shortList, upperFirst } from "./text"

// The words of a chart. Every number comes from the API, which also says what the settings that
// were left open have become: how it is drawn, and what each curve and each point stand for.

export type Chart = components["schemas"]["ChartResponse"]
export type ChartData = components["schemas"]["ChartDataResponse"]
export type ChartSettings = components["schemas"]["ChartSettingsRequest"]
export type Curve = components["schemas"]["CurveResponse"]
export type Point = components["schemas"]["PointResponse"]
export type Indicator = components["schemas"]["Indicator"]
export type Period = components["schemas"]["Period"]
export type Unit = "kilograms" | "percent" | "reps" | "sets" | "workouts"

/** What a chart shows, once its exercises have their names. */
export type Shown = Pick<
  Chart,
  | "name"
  | "exercises"
  | "muscles"
  | "methods"
  | "workouts"
  | "indicators"
  | "unit"
  | "period"
>

export const PERIODS = ["4w", "12w", "6m", "1y", "all"] satisfies Period[]

export const INDICATORS = [
  "heaviest_weight",
  "estimated_strength",
  "intensity",
  "volume",
  "best_set_reps",
  "total_reps",
  "workouts",
] satisfies Indicator[]

const UNITS: Record<Indicator, Unit> = {
  heaviest_weight: "kilograms",
  estimated_strength: "kilograms",
  intensity: "percent",
  volume: "sets",
  best_set_reps: "reps",
  total_reps: "reps",
  workouts: "workouts",
}

export const unitOf = (indicator: Indicator) => UNITS[indicator]

/** 100 kg at the squat and 8 kg at the curl make nothing. These bring several exercises together. */
export const addsUp = (indicators: Indicator[]) =>
  indicators.every((name) => ["volume", "intensity", "workouts"].includes(name))

/** The exercises and the muscles of a chart, muscles first. */
export const whoOf = (
  { exercises, muscles }: Pick<Shown, "exercises" | "muscles">,
  { t }: I18n
) => [
  ...muscles.map((muscle) => t(`muscle.${muscle}`)),
  ...exercises.map(({ name }) => name),
]

/** The charts of a page, whose exercises can be told apart. */
export function withNames(charts: Chart[], i18n: I18n): Chart[] {
  const all = charts.flatMap((chart) => [
    ...chart.exercises,
    ...exercisesOf(chart.data),
  ])
  return charts.map((chart) => ({
    ...chart,
    exercises: withMuscles(chart.exercises, all, i18n),
    data: dataWithNames(chart.data, all, i18n),
  }))
}

/** The same data, whose exercises can be told apart from all these. */
export const dataWithNames = (
  data: ChartData,
  all: Named[],
  i18n: I18n
): ChartData => ({
  ...data,
  curves: data.curves.map((curve) => ({
    ...curve,
    exercise: curve.exercise && withMuscles([curve.exercise], all, i18n)[0],
  })),
})

export const exercisesOf = ({ curves }: ChartData): Named[] =>
  curves.flatMap(({ exercise }) => exercise ?? [])

/** The one that its owner gave, or the one that its settings say. */
export function chartName(chart: Shown, form: ChartData["form"], i18n: I18n) {
  return chart.name?.trim() || nameOfSettings(chart, form, i18n)
}

/** « Développé couché : charge la plus lourde » */
export function nameOfSettings(
  chart: Shown,
  form: ChartData["form"] | undefined,
  i18n: I18n
): string {
  const { t, language } = i18n
  if (form === "week") return t("chart.nameOfWeek")
  const [first, second] = chart.indicators.map((name) => t(`chart.${name}`))
  const what = second
    ? t("chart.nameOfBoth", { first, second: lowerFirst(second) })
    : first

  const names = whoOf(chart, i18n)
  if (names.length === 0) return what
  return t("chart.nameOf", { who: who(), what: lowerFirst(what) })

  function who() {
    if (names.length <= 2) return listText(names, language)
    if (chart.exercises.length === 0) {
      return t("chart.muscleCount", { count: names.length })
    }
    if (chart.muscles.length === 0) {
      return t("chart.exerciseCount", { count: names.length })
    }
    const [first, second, ...others] = names
    return t("chart.nameOfMore", { first, second, count: others.length })
  }
}

/** Under its name: « Charge la plus lourde, top set, par séance ». */
export function chartText(chart: Shown, data: ChartData, i18n: I18n): string {
  const { t } = i18n
  const methods = methodsOf(chart, data).map((method) =>
    lowerFirst(liftName(method, i18n))
  )
  const parts =
    data.form === "week"
      ? [t("chart.setsPerMuscle"), ...methods, ...chart.workouts]
      : [
          // Two of them have their names above their scales.
          chart.indicators.length > 1
            ? ""
            : chart.indicators[0] === "volume"
              ? t("chart.volumeInSets")
              : t(`chart.${chart.indicators[0]}`),
          chart.unit === "percent" ? t("chart.inPercent") : "",
          ...methods,
          ...chart.workouts,
          t(STEPS[data.by]),
          chart.period ? lowerFirst(t(`chart.${chart.period}`)) : "",
        ]
  return upperFirst(parts.filter(Boolean).join(", "))
}

const STEPS = {
  session: "chart.perSession",
  week: "chart.perWeek",
  month: "chart.perMonth",
} as const

/** Those that were chosen, or the only one that every curve has: their names do not say it then. */
function methodsOf({ methods }: Shown, { split, curves }: ChartData) {
  if (split !== "method") return methods
  const used = new Set(curves.map(({ method }) => method))
  const exercises = new Set(curves.map(({ exercise }) => exercise?.id))
  const [method] = used
  return used.size === 1 && exercises.size > 1 && method ? [method] : []
}

/** « Top set » when there is one exercise, « Squat, top set » when there are several. */
export function curveName(
  curve: Curve,
  chart: Shown,
  { split, curves }: ChartData,
  i18n: I18n
): string {
  const { t } = i18n
  const { exercise, method, muscle, workout } = curve
  if (muscle) return t(`muscle.${muscle}`)
  if (split === "workout" && workout) return workout
  if (!exercise) {
    if (chart.workouts.length === 1) return chart.workouts[0]
    const names = whoOf(chart, i18n)
    return names.length > 0 ? shortList(names) : t("chart.allYourWorkouts")
  }

  const ofExercise = () =>
    method
      ? t("chart.curveOf", {
          exercise: exercise.name,
          method: lowerFirst(liftName(method, i18n)),
        })
      : exercise.name
  if (split !== "method") {
    return curve.has_other_methods ? ofExercise() : exercise.name
  }
  const isAlone =
    chart.exercises.length < 2 &&
    chart.muscles.length === 0 &&
    curves.every((other) => other.exercise?.id === exercise.id)
  if (isAlone && method) return liftName(method, i18n)
  const others = curves.filter((other) => other.exercise?.id === exercise.id)
  return others.length > 1 ? ofExercise() : exercise.name
}

/** « 62,5 kg », « 12 séries » or « 66 % » */
export function valueText(value: number, unit: Unit, i18n: I18n): string {
  const { t, language } = i18n
  const digits = unit === "kilograms" && value < 1000 ? 1 : 0
  const text = formatNumber(value, language, { maximumFractionDigits: digits })
  const count = Math.round(value)
  if (unit === "kilograms") return t("chart.kilograms", { value: text })
  if (unit === "percent") return t("chart.percent", { value: text })
  if (unit === "reps") return t("chart.repCount", { value: text })
  if (unit === "sets") return t("chart.setCount", { value: text, count })
  return t("chart.workoutCount", { value: text, count })
}

/** The weight of a set is the one that was typed. The others are computed. */
export const figureText = (value: number, indicator: Indicator, i18n: I18n) =>
  indicator === "heaviest_weight"
    ? weightText(value, i18n)
    : valueText(value, unitOf(indicator), i18n)

/** « +8 % » */
export function changeText(change: number, { t, language }: I18n): string {
  const value = formatNumber(change, language, {
    maximumFractionDigits: 0,
    signDisplay: "exceptZero",
  })
  return t("chart.percent", { value })
}

/**
 * With the set behind it: « 62,5 kg × 4 », or « +8 % (62,5 kg) » for a change. Nothing before the
 * first set, which the changes start from.
 */
export function pointText(
  point: Point,
  indicator: Indicator,
  isChange: boolean,
  i18n: I18n
): string | undefined {
  const figure = figureText(point.value, indicator, i18n)
  if (isChange) {
    if (point.change === null) return undefined
    const change = changeText(point.change, i18n)
    return point.reps === null
      ? change
      : i18n.t("chart.withFigure", { change, figure })
  }
  return indicator === "heaviest_weight" && point.reps !== null
    ? i18n.t("log.setOf", { weight: figure, reps: point.reps })
    : figure
}

/** Since the first point: « +10 ». Nothing when it is the same. */
export function gainText(
  points: Point[],
  indicator: Indicator,
  { language }: I18n
): string {
  const gain = (points.at(-1)?.value ?? 0) - (points[0]?.value ?? 0)
  const digits = indicator === "heaviest_weight" ? 1000 : 10
  const rounded = Math.round(gain * digits) / digits
  if (rounded === 0) return ""
  const text = formatNumber(Math.abs(rounded), language)
  return rounded > 0 ? `+${text}` : `\u2212${text}`
}

/** « Jeudi 24 décembre », « Semaine du 21 déc., en cours » or « Décembre 2026 » */
export function stepName(
  day: string,
  { by, ends_on }: Pick<ChartData, "by" | "ends_on">,
  { t, language }: I18n
): string {
  if (by === "session") return dayName(day, language, ends_on)
  if (by === "month") return monthName(day, language)
  const isOver = nextStep(day, "week") <= ends_on
  return t(isOver ? "chart.weekOf" : "chart.weekSoFar", {
    day: shortDate(day, language, ends_on),
  })
}

/** « Cette semaine », « La semaine dernière » or « Semaine du 7 déc. » */
export function weekName(
  monday: string,
  today: string,
  { t, language }: I18n
): string {
  const next = nextStep(monday, "week")
  if (next > today) return t("chart.thisWeek")
  if (nextStep(next, "week") > today) return t("chart.lastWeek")
  return t("chart.weekOf", { day: chartDay(monday, language) })
}

/** The first day of the next week, or of the next month. The next day of a workout. */
export function nextStep(day: string, by: ChartData["by"]): string {
  if (by !== "month") return addDays(day, by === "week" ? 7 : 1)
  const next = new Date(day)
  next.setUTCMonth(next.getUTCMonth() + 1, 1)
  return next.toISOString().slice(0, 10)
}

/** What the marks of a week say: « Ta moyenne sur 12 semaines ». */
export function usualText(period: Period, { t }: I18n): string {
  if (period === "all") return t("chart.usualSoFar")
  return t("chart.usual", { period: lowerFirst(t(`chart.${period}`)) })
}

/** What the API needs to draw it. */
export const settingsOf = (chart: Omit<Chart, "id" | "data">) =>
  ({
    exercise_ids: chart.exercises.map(({ id }) => id),
    muscles: chart.muscles,
    methods: chart.methods,
    workouts: chart.workouts,
    indicators: chart.indicators,
    split: chart.split,
    form: chart.form,
    by: chart.by,
    unit: chart.unit,
    period: chart.period,
    goal: chart.goal,
    points: chart.points,
    trend: chart.trend,
    zero: chart.zero,
    colors: chart.colors,
  }) satisfies ChartSettings

const COLORS = [1, 2, 3, 4, 5, 6] as const
export type Color = (typeof COLORS)[number]
export const CHART_COLORS: readonly Color[] = COLORS

/** The key of the colour of the bars of a week, in `colors`. */
export const WEEK_KEY = "week"

/**
 * The colour of each curve: its own, or the first one that no other curve has. At most six curves
 * are there at once, and two of them never have the same one: the first one keeps it, even when
 * the other had it before.
 */
export function colorsOf(
  curves: Pick<Curve, "key">[],
  own: Chart["colors"]
): Color[] {
  const taken = new Set<number>()
  const kept = curves.map(({ key }) => {
    const color = own[key]
    if (!color || taken.has(color)) return undefined
    taken.add(color)
    return color as Color
  })
  return kept.map((color) => {
    if (color) return color
    const free = COLORS.find((color) => !taken.has(color)) ?? COLORS[0]
    taken.add(free)
    return free
  })
}

/** Why there is nothing to draw. */
export function emptyReason({
  needs_choice,
  has_history,
  exercises_without_muscle,
  curves,
  week,
}: ChartData):
  | "chart.needsChoice"
  | "chart.sayMuscles"
  | "chart.nothingInPeriod"
  | "chart.noWeight"
  | "chart.nothingYet"
  | undefined {
  const hasPoints = curves.some(({ series }) =>
    series.some(({ points }) => points.length > 0)
  )
  if (hasPoints || (week && week.muscles.length > 0)) return undefined
  if (needs_choice) return "chart.needsChoice"
  if (exercises_without_muscle.length > 0) return "chart.sayMuscles"
  if (!has_history) return "chart.nothingYet"
  // Without a weight, an exercise has its curve, but no point.
  return curves.length === 0 ? "chart.nothingInPeriod" : "chart.noWeight"
}

/** What a chart does not show, under it. */
export function chartNote(data: ChartData, i18n: I18n): string | undefined {
  const { t } = i18n
  const { exercises_without_muscle: missing, hidden_curves, curves } = data
  if (missing.length > 0) {
    const [{ name }] = missing
    return t("chart.withoutMuscle", { count: missing.length, name })
  }
  if (data.form === "week") return undefined
  if (hidden_curves > 0)
    return t("chart.hiddenCurves", { count: hidden_curves })
  if (data.form === "bar") return undefined
  const days = curves.flatMap(({ series }) =>
    series.flatMap(({ points }) => points.map(({ day }) => day))
  )
  if (new Set(days).size === 1) return t("chart.onePoint")
  const canWait = curves.some(({ series }) =>
    addsUp(series.map(({ indicator }) => indicator))
  )
  if (!canWait || data.by === "session") return undefined
  return t(data.by === "week" ? "chart.weekJoins" : "chart.monthJoins")
}
