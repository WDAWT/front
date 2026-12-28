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
  points?: boolean
  trend?: boolean
  zero?: boolean
}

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
type Bar = { top: number; height: number; isUnder: boolean; color: Color }

export type Panel = {
  indicator: Indicator
  unit: Unit
  /** Changes in %, since the first point of each curve. */
  isChange: boolean
  ticks: Tick[]
  goal?: { value: number; y: number }
  /** What an SVG of 100 by 100 draws. Nothing for a single point. */
  lines: { key: string; color: Color; path: string }[]
  marks: { key: string; color: Color; mark: Color; marks: Mark[] }[]
  /** For each stop, one for each curve. */
  bars: Bar[][]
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

export type Drawing = {
  panels: Panel[]
  /** Everything that the pointer can stop on, from the oldest to the newest. */
  stops: Stop[]
}

/** What a curve draws of a point: its value, or the change since the first one. */
const heightOf = (point: Point, unit: Settings["unit"]) =>
  unit === "percent" ? point.change : point.value

export function draw(
  data: Pick<ChartData, "starts_on" | "ends_on" | "form" | "by">,
  { indicators, unit, goal, points = true, trend, zero }: Settings,
  curves: DrawnCurve[],
  size: ChartSize
): Drawing {
  const isBar = data.form === "bar"
  const days = daysOf(curves)
  const stops = isBar ? barStops(data, days) : lineStops(data, days)
  const places = new Map(stops.map((stop) => [stop.day, stop.x]))
  const isSmall = size === 6 || indicators.length > 1
  const room = (size === 1 ? 60 : 28) / Math.max(curves.length / 3, 1)

  const panels = indicators.map((indicator, index) => {
    const series = curves.map(({ curve, ...looks }) => ({
      ...looks,
      key: curve.key,
      points: curve.series[index].points.flatMap((point) => {
        const height = heightOf(point, unit)
        return height === null ? [] : [{ day: point.day, height }]
      }),
    }))
    // It is in the unit of the first indicator: a change has none.
    const aim = index === 0 && unit === "real" && goal ? goal : undefined
    const isChange = unit === "percent"
    const kind = isChange ? "percent" : unitOf(indicator)
    const ticks = scaleOf(
      [
        ...series.flatMap(({ points }) => points.map(({ height }) => height)),
        ...(aim ? [aim] : []),
      ],
      {
        unit: kind,
        hasZero: isBar || Boolean(zero) || isChange,
        canBeUnder: isChange,
        most: isSmall ? 2 : 4,
      }
    )
    const [low, high] = [ticks[0], ticks.at(-1)!]
    const y = (value: number) => 100 - ((value - low) / (high - low)) * 100
    const isSparse =
      Math.max(...series.map(({ points }) => points.length)) <= room

    return {
      indicator,
      unit: kind,
      isChange,
      ticks: ticks.map((value) => ({
        value,
        y: y(value),
        isBase: value === 0,
      })),
      goal: aim ? { value: aim, y: y(aim) } : undefined,
      lines: isBar
        ? []
        : series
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
        : series.map(({ key, color, mark, points: all }) => ({
            key,
            color,
            mark,
            marks: all.map(({ day, height }, k) => ({
              day,
              x: places.get(day)!,
              y: y(height),
              // The last one always has its mark.
              isShown: (points && isSparse) || k === all.length - 1,
              isFaint: Boolean(trend),
            })),
          })),
      bars: isBar
        ? stops.map(({ day }) =>
            series.map(({ color, points }) => {
              const value =
                points.find((point) => point.day === day)?.height ?? 0
              return {
                color,
                top: Math.min(y(value), y(0)),
                height: Math.abs(y(value) - y(0)),
                isUnder: value < 0,
              }
            })
          )
        : [],
    }
  })
  return { panels, stops }
}

/** Every day where one of these curves has a point, from the oldest. */
function daysOf(curves: DrawnCurve[]): string[] {
  const days = curves.flatMap(({ curve }) =>
    curve.series.flatMap(({ points }) => points.map(({ day }) => day))
  )
  return [...new Set(days)].sort()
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

/** The figures of the scale, from the lowest to the highest: 0, 20, 40 and not 0, 17, 34. */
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
const TINY = 1e-9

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
