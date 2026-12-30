import type { i18n as I18n } from "i18next"

import type { components } from "@/api/schema"

import { changeText, colorsOf, stepName, type Color } from "./chart"
import { dayName, nearDay, shortDate } from "./dates"
import { SCORES, timeSlept } from "./health"
import { formatNumber } from "./numbers"
import { weightText } from "./task"
import { listText, lowerFirst, upperFirst } from "./text"

// The words of a chart of the health entries. As for the workouts, every number comes from the
// API, which also says what the settings that were left open have become.

export type HealthChart = components["schemas"]["HealthChartResponse"]
export type HealthChartData = components["schemas"]["HealthChartDataResponse"]
export type HealthChartSettings =
  components["schemas"]["HealthChartSettingsRequest"]
export type HealthCurve = components["schemas"]["HealthCurveResponse"]
export type HealthPoint = components["schemas"]["HealthPointResponse"]
export type HealthIndicator = components["schemas"]["HealthIndicator"]
export type HealthUnit = "kilograms" | "minutes" | "score"

/** What a chart shows. */
export type ShownHealth = Pick<
  HealthChart,
  "name" | "indicators" | "unit" | "period"
>

/** In the order of the form, which is the one of the API too. */
export const HEALTH_INDICATORS = [
  "weight",
  "sleep_duration",
  "sleep_quality",
  "digestion_quality",
  "stress_level",
  "pain_level",
  "fatigue_level",
] satisfies HealthIndicator[]

/** One colour for each: with more curves, nobody could tell them apart. */
export const MOST_INDICATORS = 6

export const healthUnitOf = (indicator: HealthIndicator): HealthUnit =>
  indicator === "weight"
    ? "kilograms"
    : indicator === "sleep_duration"
      ? "minutes"
      : "score"

/** Its whole name, alone or in the form. */
export const FULL_NAMES = {
  weight: "health.weight",
  sleep_duration: "health.sleepTime",
  sleep_quality: "health.sleep_quality",
  digestion_quality: "health.digestion_quality",
  stress_level: "health.stress_level",
  pain_level: "health.pain_level",
  fatigue_level: "health.fatigue_level",
} as const satisfies Record<HealthIndicator, string>

/** Beside others. « Sommeil » would not say if it is about its duration or its quality. */
export const CURVE_NAMES = {
  ...FULL_NAMES,
  digestion_quality: "health.digestion_quality_short",
  stress_level: "health.stress_level_short",
} as const satisfies Record<HealthIndicator, string>

/** The one that its owner gave, or the one that its settings say. */
export const healthChartName = (chart: ShownHealth, i18n: I18n) =>
  chart.name?.trim() || nameOfIndicators(chart.indicators, i18n)

/** « Poids », « Stress et fatigue » or « Poids, stress et 3 autres » */
export function nameOfIndicators(
  indicators: HealthIndicator[],
  { t, language }: I18n
): string {
  if (indicators.length === 1) return t(FULL_NAMES[indicators[0]])
  const [first, ...others] = indicators.map((name, index) =>
    index === 0 ? t(CURVE_NAMES[name]) : lowerFirst(t(CURVE_NAMES[name]))
  )
  if (others.length < 3) return listText([first, ...others], language)
  return t("chart.nameOfMore", {
    first,
    second: others[0],
    count: others.length - 1,
  })
}

/** Under its name: « En kg, à chaque fiche ». */
export function healthChartText(
  chart: ShownHealth,
  data: Pick<HealthChartData, "by" | "curves">,
  { t }: I18n
): string {
  const { indicators, unit, period } = chart
  const isAlone = indicators.length === 1
  const units = unitsOf(data.curves, indicators)
  return upperFirst(
    [
      // With several of them, their curves say it.
      isAlone && chart.name?.trim() ? t(FULL_NAMES[indicators[0]]) : "",
      unit === "percent"
        ? t("chart.inPercent")
        : units.length > 1
          ? // Each scale says its own.
            ""
          : units[0] === "kilograms"
            ? t("healthChart.inKilos")
            : units[0] === "score"
              ? t(isAlone ? "healthChart.scoreOf" : "healthChart.scoresOf")
              : "",
      t(STEPS[data.by]),
      period ? lowerFirst(t(`chart.${period}`)) : "",
    ]
      .filter(Boolean)
      .join(", ")
  )
}

const STEPS = {
  entry: "healthChart.eachEntry",
  week: "healthChart.averagePerWeek",
  month: "healthChart.averagePerMonth",
} as const

/** Those of the curves that have something to draw, or of all of them. */
function unitsOf(
  curves: Pick<HealthCurve, "indicator" | "points">[],
  indicators: HealthIndicator[]
): HealthUnit[] {
  const drawn = curves
    .filter(({ points }) => points.length > 0)
    .map(({ indicator }) => indicator)
  const all = drawn.length > 0 ? drawn : indicators
  return [...new Set(all.map(healthUnitOf))]
}

/** The indicators that one scale measures: they are never on the same one with two units. */
export function healthPanels(
  curves: Pick<HealthCurve, "indicator" | "points">[],
  unit: HealthChart["unit"]
): HealthIndicator[][] {
  const drawn = curves.filter(({ points }) => points.length > 0)
  const all = (drawn.length > 0 ? drawn : curves).map(
    ({ indicator }) => indicator
  )
  if (unit === "percent") return [all]
  return [...new Set(all.map(healthUnitOf))].map((kind) =>
    all.filter((indicator) => healthUnitOf(indicator) === kind)
  )
}

/** Above a scale, when there are several: « Poids, en kg » or « Notes sur 10 ». */
export function panelName(indicators: HealthIndicator[], { t }: I18n): string {
  const [first, ...others] = indicators
  if (others.length > 0) return t("healthChart.scores")
  const name = t(FULL_NAMES[first])
  const unit = healthUnitOf(first)
  if (unit === "minutes") return name
  return t(
    unit === "kilograms"
      ? "healthChart.nameInKilos"
      : "healthChart.nameInScore",
    { name }
  )
}

/** A number as it was typed, or an average: one decimal is enough for this one. */
type Precision = "typed" | "average"

export const precisionOf = ({ by }: Pick<HealthChartData, "by">): Precision =>
  by === "entry" ? "typed" : "average"

/** « 64,2 kg », « 7 h 20 » or « 6,4 » */
export function healthValueText(
  value: number,
  indicator: HealthIndicator,
  precision: Precision,
  i18n: I18n
): string {
  const { t, language } = i18n
  const unit = healthUnitOf(indicator)
  if (unit === "minutes") return timeSlept(Math.round(value), t)
  const rounded = precision === "typed" ? value : Math.round(value * 10) / 10
  return unit === "kilograms"
    ? weightText(rounded, i18n)
    : formatNumber(rounded, language)
}

/**
 * Beside a scale. Its unit is above it, or under the name of the chart: only a time keeps its own,
 * in short, because « 7 h 30 min » would not fit.
 */
export function healthTickText(
  value: number,
  indicator: HealthIndicator,
  unit: HealthChart["unit"],
  i18n: I18n
): string {
  if (unit === "percent") return changeText(value, i18n)
  if (healthUnitOf(indicator) !== "minutes") {
    return formatNumber(value, i18n.language)
  }
  const minutes = value % 60
  return value > 60 && minutes > 0
    ? i18n.t("healthChart.timeTick", {
        hours: Math.floor(value / 60),
        minutes: `${minutes}`.padStart(2, "0"),
      })
    : timeSlept(value, i18n.t)
}

/** Where a curve is now, beside its name, with what changed since its first point: « −1,6 ». */
export function lastText(
  { points, indicator }: Pick<HealthCurve, "points" | "indicator">,
  unit: HealthChart["unit"],
  precision: Precision,
  i18n: I18n
): { value?: string; gain?: string } {
  const last = points.at(-1)
  if (!last) return {}
  if (unit === "percent") {
    return last.change === null ? {} : { value: changeText(last.change, i18n) }
  }
  return {
    value: healthValueText(last.value, indicator, precision, i18n),
    gain: gainOf(last.value - points[0].value, indicator, precision, i18n),
  }
}

function gainOf(
  gain: number,
  indicator: HealthIndicator,
  precision: Precision,
  { t, language }: I18n
): string | undefined {
  const isTime = healthUnitOf(indicator) === "minutes"
  // The scales of a weight have three decimals at most.
  const digits = isTime ? 1 : precision === "typed" ? 1000 : 10
  const size = Math.round(Math.abs(gain) * digits) / digits
  if (size === 0) return undefined
  const text = isTime ? timeSlept(size, t) : formatNumber(size, language)
  return gain > 0 ? `+${text}` : `\u2212${text}`
}

/**
 * What the pointer reads: « 64,2 kg », « 6 sur 10 », or « −2 % (64,2 kg) » for a change. Nothing
 * before the first answer that the changes can start from.
 */
export function healthPointText(
  point: Pick<HealthPoint, "value" | "change">,
  indicator: HealthIndicator,
  unit: HealthChart["unit"],
  precision: Precision,
  i18n: I18n
): string | undefined {
  const text = healthValueText(point.value, indicator, precision, i18n)
  const figure =
    healthUnitOf(indicator) === "score"
      ? i18n.t("health.outOfTen", { score: text })
      : text
  if (unit === "real") return figure
  if (point.change === null) return undefined
  return i18n.t("chart.withFigure", {
    change: changeText(point.change, i18n),
    figure,
  })
}

/** Every point of a day, whatever its curve. */
const pointsOf = ({ curves }: Pick<HealthChartData, "curves">, day: string) =>
  curves.flatMap(({ points }) => points.filter((point) => point.day === day))

/** « Jeudi 24 décembre », « Semaine du 21 déc. » or « Décembre 2026 » */
export function healthStepName(
  day: string,
  data: Pick<HealthChartData, "by" | "ends_on" | "curves">,
  i18n: I18n
): string {
  const { by, ends_on } = data
  if (by !== "entry") return stepName(day, { by, ends_on }, i18n)
  return isWeekEntry(data, day)
    ? i18n.t("chart.weekOf", { day: shortDate(day, i18n.language, ends_on) })
    : dayName(day, i18n.language, ends_on)
}

/** The same in a table, where a day is shorter: « mer. 23 déc. ». */
export function healthRowName(
  day: string,
  data: Pick<HealthChartData, "by" | "ends_on" | "curves">,
  i18n: I18n
): string {
  return data.by === "entry" && !isWeekEntry(data, day)
    ? nearDay(day, i18n.language, data.ends_on)
    : healthStepName(day, data, i18n)
}

/** An entry of a whole week is on its Monday, which may have its own entry too. */
function isWeekEntry(data: Pick<HealthChartData, "curves">, day: string) {
  const points = pointsOf(data, day)
  return (
    points.length > 0 &&
    points.every(({ entry_period }) => entry_period === "week")
  )
}

/** Every day that has a point, from the oldest. */
export const healthDays = (curves: Pick<HealthCurve, "points">[]): string[] =>
  [
    ...new Set(curves.flatMap(({ points }) => points.map(({ day }) => day))),
  ].sort()

/** Why there is nothing to draw. */
export function healthEmptyReason({
  has_history,
  curves,
}: Pick<HealthChartData, "has_history" | "curves">):
  "chart.nothingInPeriod" | "healthChart.nothingYet" | undefined {
  if (curves.some(({ points }) => points.length > 0)) return undefined
  return has_history ? "chart.nothingInPeriod" : "healthChart.nothingYet"
}

/** What helps to read it, under it. */
export function healthChartNote(
  data: Pick<HealthChartData, "curves">,
  form: HealthChart["form"]
): "healthChart.onePoint" | "healthChart.mixedScores" | undefined {
  if (form === "line" && healthDays(data.curves).length === 1) {
    return "healthChart.onePoint"
  }
  const tones = new Set(
    data.curves
      .filter(({ points }) => points.length > 0)
      .map(({ indicator }) => toneOf(indicator))
      .filter(Boolean)
  )
  // A high stress and a high quality are opposite news.
  return tones.size > 1 ? "healthChart.mixedScores" : undefined
}

const toneOf = (indicator: HealthIndicator) =>
  SCORES.find(({ name }) => name === indicator)?.tone

/** What the API needs to draw it. */
export const healthSettingsOf = (chart: Omit<HealthChart, "id" | "data">) =>
  ({
    indicators: chart.indicators,
    form: chart.form,
    by: chart.by,
    unit: chart.unit,
    period: chart.period,
    goal: chart.goal,
    points: chart.points,
    trend: chart.trend,
    zero: chart.zero,
    colors: chart.colors,
  }) satisfies HealthChartSettings

export type DrawnHealthCurve = {
  curve: HealthCurve
  color: Color
  /** Its mark, which tells it apart without its colour. */
  mark: Color
}

/** Each curve with its looks. Its mark is its place in the chart. */
export function drawnHealth(
  curves: HealthCurve[],
  colors: HealthChart["colors"]
): DrawnHealthCurve[] {
  const all = colorsOf(
    curves.map(({ indicator }) => ({ key: indicator })),
    colors as Record<string, number>
  )
  return curves.map((curve, index) => ({
    curve,
    color: all[index],
    mark: (index + 1) as Color,
  }))
}
