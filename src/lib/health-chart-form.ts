import type { ParseKeys } from "i18next"

import type { ErrorKey } from "./errors"
import {
  HEALTH_INDICATORS,
  healthSettingsOf,
  healthUnitOf,
  MOST_INDICATORS,
  type HealthChart,
  type HealthIndicator,
  type HealthUnit,
} from "./health-chart"
import { numberField, parseNumber } from "./numbers"

// The form of a chart of the health entries. What it holds is a chart too: only its goal is as it
// was typed, with a sleep in hours.

export type HealthChartFields = Omit<HealthChart, "id" | "data" | "goal"> & {
  goal: string
}

export const HEALTH_TEMPLATES = [
  "weight",
  "sleep",
  "both",
  "tension",
  "scores",
  "free",
] as const
export type HealthTemplate = (typeof HEALTH_TEMPLATES)[number]

/** « Partir de zéro » */
export const BLANK_HEALTH: HealthChartFields = {
  name: null,
  indicators: ["weight"],
  form: "line",
  by: null,
  unit: "real",
  period: null,
  goal: "",
  points: true,
  trend: false,
  zero: false,
  colors: {},
}

/** What each of them starts with. */
const STARTS: Record<HealthTemplate, Partial<HealthChartFields>> = {
  // One kilo more after a big dinner says nothing.
  weight: { trend: true },
  sleep: { indicators: ["sleep_duration", "sleep_quality"] },
  both: { indicators: ["weight", "sleep_duration"], by: "week" },
  tension: { indicators: ["stress_level", "fatigue_level"] },
  // Five curves of one point a day would be a scribble.
  scores: {
    indicators: HEALTH_INDICATORS.filter(
      (indicator) => healthUnitOf(indicator) === "score"
    ),
    by: "week",
  },
  free: {},
}

export const healthFieldsOfTemplate = (
  template: HealthTemplate
): HealthChartFields => ({ ...BLANK_HEALTH, ...STARTS[template] })

/** A sleep is typed in hours, and saved in minutes. */
const goalFactor = ([first]: HealthIndicator[]) =>
  healthUnitOf(first) === "minutes" ? 60 : 1

export const healthFieldsOfChart = (
  { goal, ...chart }: HealthChart,
  language: string
): HealthChartFields => ({
  ...chart,
  goal:
    goal === null
      ? ""
      : numberField(goal / goalFactor(chart.indicators), language),
})

/** The same chart, with its goal as a number. Nothing for one that says nothing. */
export function drawnHealthOf(fields: HealthChartFields) {
  const factor = goalFactor(fields.indicators)
  const goal = (parseNumber(fields.goal) ?? 0) * factor
  return { ...fields, goal: (factor === 1 ? goal : Math.round(goal)) || null }
}

/** What the API saves. */
export const healthChartOf = (fields: HealthChartFields) => ({
  ...healthSettingsOf(drawnHealthOf(fields)),
  name: fields.name?.trim() || null,
})

/** The settings that change the numbers. The others only change how they look. */
export type HealthQuestion = Pick<
  HealthChartFields,
  "indicators" | "form" | "by" | "period"
>

export const healthQuestionOf = ({
  indicators,
  form,
  by,
  period,
}: HealthQuestion): HealthQuestion => ({ indicators, form, by, period })

export const isFull = (indicators: HealthIndicator[]) =>
  indicators.length >= MOST_INDICATORS

/**
 * One more, or one less: the last one stays. They keep the order of the form, and a goal goes away
 * with the indicator that it is about.
 */
export function withHealthPicked(
  { indicators, goal }: Pick<HealthChartFields, "indicators" | "goal">,
  picked: HealthIndicator
): Pick<HealthChartFields, "indicators" | "goal"> {
  const isOn = indicators.includes(picked)
  if (isOn ? indicators.length === 1 : isFull(indicators)) {
    return { indicators, goal }
  }
  const next = HEALTH_INDICATORS.filter((name) =>
    name === picked ? !isOn : indicators.includes(name)
  )
  return { indicators: next, goal: next[0] === indicators[0] ? goal : "" }
}

/** A change in % has none. */
export const canHaveHealthGoal = ({ unit }: Pick<HealthChartFields, "unit">) =>
  unit === "real"

/** The bars, the changes and the notes already do. */
export const canStartAtZero = ({
  unit,
  form,
  indicators,
}: Pick<HealthChartFields, "unit" | "form" | "indicators">) =>
  unit === "real" &&
  form === "line" &&
  indicators.some((indicator) => healthUnitOf(indicator) !== "score")

/** The most that an entry takes, as it is typed. */
const MOST_GOALS: Record<HealthUnit, number> = {
  kilograms: 500,
  minutes: 24,
  score: 10,
}

/** Optional, above 0, and no more than what an entry takes. */
export function healthGoalError({
  goal,
  indicators,
}: Pick<HealthChartFields, "goal" | "indicators">):
  | ErrorKey
  | Extract<ParseKeys, `healthChartForm.goalOver_${string}`>
  | undefined {
  if (!goal.trim()) return undefined
  const value = parseNumber(goal)
  if (!value) return "errors.invalid_goal"
  const unit = healthUnitOf(indicators[0])
  return value > MOST_GOALS[unit]
    ? `healthChartForm.goalOver_${unit}`
    : undefined
}
