import {
  drawPanels,
  heightOf,
  scaleOf,
  TINY,
  type ChartSize,
  type Panel,
  type Stop,
} from "./chart-drawing"
import {
  healthDays,
  healthPanels,
  healthUnitOf,
  type DrawnHealthCurve,
  type HealthChart,
  type HealthChartData,
  type HealthIndicator,
} from "./health-chart"

// Where everything goes in a chart of the health entries. Kilos, hours and notes never share a
// scale: each unit has its own, one under the other, over the same days.

export type HealthPanel = Panel & { indicators: HealthIndicator[] }

export function drawHealth(
  data: Pick<HealthChartData, "starts_on" | "ends_on" | "by">,
  chart: Pick<
    HealthChart,
    "indicators" | "form" | "unit" | "goal" | "points" | "trend" | "zero"
  >,
  curves: DrawnHealthCurve[],
  size: ChartSize
): { panels: HealthPanel[]; stops: Stop[] } {
  const { form, unit, goal } = chart
  const isChange = unit === "percent"
  const hasZero = form === "bar" || chart.zero || isChange
  const groups = healthPanels(
    curves.map(({ curve }) => curve),
    unit
  )
  const { panels, stops } = drawPanels(
    healthTime(data, form),
    chart,
    healthDays(curves.map(({ curve }) => curve)),
    groups.map((indicators) => ({
      lines: curves
        .filter(({ curve }) => indicators.includes(curve.indicator))
        .map(({ curve, color, mark }) => ({
          key: curve.indicator,
          color,
          mark,
          points: curve.points.flatMap((point) => {
            const height = heightOf(point, unit)
            return height === null ? [] : [{ day: point.day, height }]
          }),
        })),
      // It is about the first indicator, in its unit.
      goal:
        !isChange && goal && indicators.includes(chart.indicators[0])
          ? goal
          : undefined,
      scale: (values, most) => {
        if (isChange) {
          return scaleOf(values, {
            unit: "percent",
            hasZero,
            canBeUnder: true,
            most,
          })
        }
        const kind = healthUnitOf(indicators[0])
        if (kind === "score") return most > 2 ? SCORES_IN_FIVE : SCORES_IN_TWO
        if (kind === "minutes") return timeScale(values, { hasZero, most })
        return scaleOf(values, {
          unit: "kilograms",
          hasZero,
          canBeUnder: false,
          most,
        })
      },
      hasZeroes: true,
    })),
    size
  )
  return {
    stops,
    panels: panels.map((panel, index) => ({
      ...panel,
      indicators: groups[index],
    })),
  }
}

/** The days follow the calendar, as for the workouts. */
export const healthTime = (
  {
    starts_on,
    ends_on,
    by,
  }: Pick<HealthChartData, "starts_on" | "ends_on" | "by">,
  form: HealthChart["form"]
) => ({
  starts_on,
  ends_on,
  form,
  by: by === "entry" ? ("session" as const) : by,
})

/** A note always has the same scale: a 6 is at the same height in every chart. */
const SCORES_IN_FIVE = [0, 2, 4, 6, 8, 10]
const SCORES_IN_TWO = [0, 5, 10]

/** In minutes. A clock has no 25 minutes, and 100 minutes say nothing. */
const TIME_STEPS = [15, 30, 60, 120, 180, 240, 360, 720]

/** « 6 h 30, 7 h, 7 h 30 » and not « 6 h 40, 7 h 05, 7 h 30 ». */
export function timeScale(
  values: number[],
  { hasZero, most }: { hasZero: boolean; most: number }
): number[] {
  const all = [
    ...(values.length > 0 ? values : [0, 60]),
    ...(hasZero ? [0] : []),
  ]
  let low = Math.min(...all)
  let high = Math.max(...all)
  // Almost the same nights: a few minutes must not look like a cliff.
  if (high - low < ROOM) {
    if (!hasZero) low = Math.max(low - ROOM / 2, 0)
    high += ROOM / 2
  }
  const step =
    TIME_STEPS.find((step) => step >= (high - low) / most - TINY) ??
    TIME_STEPS.at(-1)!
  const ticks = [Math.floor(low / step) * step]
  while (ticks.at(-1)! < high) ticks.push(ticks.at(-1)! + step)
  return ticks
}

const ROOM = 30
