import {
  nextStep,
  unitOf,
  type ChartData,
  type Color,
  type Curve,
  type Indicator,
  type Point,
  type Unit,
} from "./chart"
import { addDays, daysBetween } from "./dates"

// Where everything goes in a chart, in % of the place that it has: from the left, and from the top.

/** How many charts are on the screen, or the one of the form. */
export type ChartSize = 1 | 2 | 3 | 4 | 6 | "preview"

export type DrawnCurve = {
  curve: Curve
  color: Color
  /** Its mark, which tells it apart without its colour. */
  mark: Color
}

type Settings = {
  indicators: Indicator[]
  unit: "real" | "percent"
  goal?: number | null
  zero?: boolean
} & Looks

/** What changes the lines, and not where they go. */
type Looks = { points?: boolean; trend?: boolean }

export type Tick = { value: number; y: number; isBase: boolean }
type Mark = {
  day: string
  x: number
  y: number
  /** Without it, it only appears under the pointer. */
  isShown: boolean
  /** The trend goes beside it. */
  isFaint: boolean
}
type Bar = {
  top: number
  height: number
  isUnder: boolean
  color: Color
  /** It has no height, but it is an answer: a pain of 0 is not a missing one. */
  isZero?: true
}

/** A scale, with everything that is measured with it. */
export type Panel = {
  ticks: Tick[]
  goal?: { value: number; y: number }
  /** What an SVG of 100 by 100 draws. Nothing for a single point. */
  lines: { key: string; color: Color; path: string }[]
  marks: { key: string; color: Color; mark: Color; marks: Mark[] }[]
  /** For each stop, one for each curve. */
  bars: Bar[][]
}

/** The one of an indicator of the workouts. */
export type IndicatorPanel = Panel & {
  indicator: Indicator
  unit: Unit
  /** Changes in %, since the first point of each curve. */
  isChange: boolean
}

export type Stop = {
  day: string
  /** The middle of a bar, or the place of a point. */
  x: number
  /** What the pointer reaches it from, and how wide it is. */
  from: number
  width: number
  /** Of a bar: its week or its month is not over. */
  isOpen: boolean
}

export type Drawing<OnePanel = Panel> = {
  panels: OnePanel[]
  /** Everything that the pointer can stop on, from the oldest to the newest. */
  stops: Stop[]
}

/** What a curve draws of a point: its value, or the change since the first one. */
export const heightOf = (
  point: Pick<Point, "value" | "change">,
  unit: Settings["unit"]
) => (unit === "percent" ? point.change : point.value)

export function draw(
  data: Pick<ChartData, "starts_on" | "ends_on" | "form" | "by">,
  { indicators, unit, goal, zero, ...looks }: Settings,
  curves: DrawnCurve[],
  size: ChartSize
): Drawing<IndicatorPanel> {
  const isChange = unit === "percent"
  const kindOf = (indicator: Indicator) =>
    isChange ? "percent" : unitOf(indicator)
  const { panels, stops } = drawPanels(
    data,
    looks,
    daysOf(curves),
    indicators.map((indicator, index) => ({
      lines: curves.map(({ curve, color, mark }) => ({
        key: curve.key,
        color,
        mark,
        points: curve.series[index].points.flatMap((point) => {
          const height = heightOf(point, unit)
          return height === null ? [] : [{ day: point.day, height }]
        }),
      })),
      // It is in the unit of the first indicator: a change has none.
      goal: index === 0 && !isChange && goal ? goal : undefined,
      scale: (values, most) =>
        scaleOf(values, {
          unit: kindOf(indicator),
          hasZero: data.form === "bar" || Boolean(zero) || isChange,
          canBeUnder: isChange,
          most,
        }),
    })),
    size
  )
  return {
    stops,
    panels: panels.map((panel, index) => ({
      ...panel,
      indicator: indicators[index],
      unit: kindOf(indicators[index]),
      isChange,
    })),
  }
}

/** Every day where one of these curves has a point, from the oldest. */
function daysOf(curves: DrawnCurve[]): string[] {
  const days = curves.flatMap(({ curve }) =>
    curve.series.flatMap(({ points }) => points.map(({ day }) => day))
  )
  return [...new Set(days)].sort()
}

/** What one scale measures. */
export type PanelToDraw = {
  lines: {
    key: string
    color: Color
    mark: Color
    points: { day: string; height: number }[]
  }[]
  goal?: number
  /** Its figures, from the lowest to the highest, in so many steps at most, about. */
  scale: (values: number[], most: number) => number[]
  /** A 0 is an answer: its bar must show. */
  hasZeroes?: boolean
}

/** One under the other, over the same days. */
export function drawPanels(
  time: Time & Pick<ChartData, "form">,
  { points: hasPoints = true, trend }: Looks,
  /** Every day that has something, from the oldest. */
  days: string[],
  panels: PanelToDraw[],
  size: ChartSize
): Drawing {
  const isBar = time.form === "bar"
  const stops = isBar ? barStops(time, days) : lineStops(time, days)
  const places = new Map(stops.map((stop) => [stop.day, stop.x]))
  const isSmall = size === 6 || panels.length > 1

  return {
    stops,
    panels: panels.map(({ lines, goal, scale, hasZeroes }) => {
      const room = (size === 1 ? 60 : 28) / Math.max(lines.length / 3, 1)
      const isSparse =
        Math.max(...lines.map(({ points }) => points.length)) <= room
      const ticks = scale(
        [
          ...lines.flatMap(({ points }) => points.map(({ height }) => height)),
          ...(goal ? [goal] : []),
        ],
        isSmall ? 2 : 4
      )
      const [low, high] = [ticks[0], ticks.at(-1)!]
      const y = (value: number) => 100 - ((value - low) / (high - low)) * 100

      return {
        ticks: ticks.map((value) => ({
          value,
          y: y(value),
          isBase: value === 0,
        })),
        goal: goal ? { value: goal, y: y(goal) } : undefined,
        lines: isBar
          ? []
          : lines
              .filter(({ points }) => points.length > 1)
              .map(({ key, color, points }) => ({
                key,
                color,
                path: pathOf(
                  (trend ? smooth(points) : points).map(
                    ({ day, height }): [number, number] => [
                      places.get(day)!,
                      y(height),
                    ]
                  )
                ),
              })),
        marks: isBar
          ? []
          : lines.map(({ key, color, mark, points }) => ({
              key,
              color,
              mark,
              marks: points.map(({ day, height }, k) => ({
                day,
                x: places.get(day)!,
                y: y(height),
                // The last one always has its mark.
                isShown: (hasPoints && isSparse) || k === points.length - 1,
                isFaint: Boolean(trend),
              })),
            })),
        bars: isBar
          ? stops.map(({ day }) =>
              lines.map(({ color, points }) => {
                const height = points.find((point) => point.day === day)?.height
                const value = height ?? 0
                return {
                  color,
                  top: Math.min(y(value), y(0)),
                  height: Math.abs(y(value) - y(0)),
                  isUnder: value < 0,
                  ...(hasZeroes && height === 0 && { isZero: true as const }),
                }
              })
            )
          : [],
      }
    }),
  }
}

type Time = Pick<ChartData, "starts_on" | "ends_on" | "by">

/** A point follows the calendar, a little inside the edges. */
function lineStops({ starts_on, ends_on }: Time, days: string[]): Stop[] {
  const places = days.map((day) => placeOf(day, starts_on, ends_on))
  return days.map((day, index) => {
    const x = places[index]
    const from = index > 0 ? (places[index - 1] + x) / 2 : 0
    const to = index < days.length - 1 ? (x + places[index + 1]) / 2 : 100
    return { day, x, from, width: to - from, isOpen: false }
  })
}

const placeOf = (day: string, start: string, end: string) =>
  2 + (daysBetween(start, day) / Math.max(daysBetween(start, end), 1)) * 96

/** Every week and every month has its place, even without a bar. */
function barStops({ starts_on, ends_on, by }: Time, days: string[]): Stop[] {
  const all = by === "session" ? days : []
  if (by !== "session") {
    for (let day = starts_on; day <= ends_on; day = nextStep(day, by)) {
      all.push(day)
    }
  }
  const width = 100 / all.length
  return all.map((day, index) => ({
    day,
    x: (index + 0.5) * width,
    from: index * width,
    width,
    isOpen: by !== "session" && nextStep(day, by) > ends_on,
  }))
}

/** Each point with the ones beside it: it evens out the good and the bad days. */
function smooth<Item extends { height: number }>(points: Item[]): Item[] {
  return points.map((point, index) => {
    const near = points.slice(Math.max(index - 1, 0), index + 2)
    const sum = near.reduce((total, { height }) => total + height, 0)
    return { ...point, height: sum / near.length }
  })
}

const pathOf = (points: [number, number][]) =>
  points
    .map(([x, y], index) => `${index ? "L" : "M"}${round(x)} ${round(y)}`)
    .join("")

const round = (value: number) => Math.round(value * 100) / 100

type Scale = {
  unit: Unit
  hasZero: boolean
  canBeUnder: boolean
  /** How many steps, about. */
  most: number
}

/** The figures of a scale, from the lowest to the highest: 0, 20, 40 and not 0, 17, 34. */
export function scaleOf(
  values: number[],
  { unit, hasZero, canBeUnder, most }: Scale
): number[] {
  // Nobody does half a set.
  const isCount = unit !== "kilograms" && unit !== "percent"
  const all = values.length > 0 ? values : [0, 1]
  let low = Math.min(...all, ...(hasZero ? [0] : []))
  let high = Math.max(...all, ...(hasZero ? [0] : []))
  // Almost flat: without some room, a tiny change would look like a cliff.
  const room = isCount ? 1 : high * 0.04
  if (high === low || high - low < (isCount ? 2 : room)) {
    if (!hasZero) low -= room
    high += room || 1
  }
  if (!canBeUnder) low = Math.max(low, 0)

  const step = stepOf((high - low) / most, unit !== "kilograms")
  const ticks: number[] = []
  let tick = Math.floor(low / step + TINY) * step
  while (ticks.length === 0 || ticks.at(-1)! < high - TINY) {
    ticks.push(Math.round(tick * 10_000) / 10_000)
    tick += step
  }
  return ticks
}

/** What computers lose when they divide. */
export const TINY = 1e-9

function stepOf(least: number, isWhole: boolean): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(least, 1e-6)))
  const step = [1, 2, 2.5, 5, 10]
    // Kilos have two decimals, and the others none.
    .filter((round) => round !== 2.5 || power >= (isWhole ? 10 : 0.1))
    .map((round) => round * power)
    .find((step) => step >= least - TINY)!
  return isWhole ? Math.max(step, 1) : step
}

export type AxisDay = { day: string; x: number; as: "day" | "month" | "year" }

/** The days under a chart: seven at most. */
export function axisOf(
  { starts_on, ends_on, form, by }: Time & Pick<ChartData, "form">,
  stops: Stop[]
): AxisDay[] {
  if (form === "bar") {
    // The last one always has its name.
    const gap = Math.ceil(stops.length / 6)
    return stops
      .filter((_, index) => (stops.length - 1 - index) % gap === 0)
      .map(({ day, x }) => ({
        day,
        x,
        as: by !== "month" ? "day" : stops.length > 12 ? "year" : "month",
      }))
  }

  const at = (day: string) => placeOf(day, starts_on, ends_on)
  const days = daysBetween(starts_on, ends_on)
  const axis: AxisDay[] = []
  if (days <= 100) {
    const gap = days <= 30 ? 7 : 14
    // Closer to the end, a name would go over the edge.
    for (let index = 0; index <= days - 2; index += gap) {
      const day = addDays(starts_on, index)
      axis.push({ day, x: at(day), as: "day" })
    }
    return axis
  }
  const months = Math.round(days / 30.4)
  const gap = Math.ceil(months / 7)
  const last = addDays(ends_on, -4)
  let index = 0
  for (
    let day = firstMonth(starts_on);
    day <= last;
    day = nextStep(day, "month")
  ) {
    if (index % gap === 0) {
      axis.push({ day, x: at(day), as: months > 12 ? "year" : "month" })
    }
    index += 1
  }
  return axis
}

/** The first one that starts in the period. */
const firstMonth = (day: string) =>
  day.endsWith("-01") ? day : nextStep(day, "month")

/** The stop under the pointer, at so many % of the left. */
export function stopAt(stops: Stop[], x: number): Stop | undefined {
  return stops.find(({ from, width }) => x < from + width) ?? stops.at(-1)
}
