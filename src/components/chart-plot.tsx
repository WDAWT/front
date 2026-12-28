import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react"
import { useTranslation } from "react-i18next"

import { ChartMark, curveClassName } from "@/components/chart-mark"
import {
  changeText,
  curveName,
  pointText,
  stepName,
  valueText,
  type Chart,
  type ChartData,
} from "@/lib/chart"
import {
  axisOf,
  draw,
  stopAt,
  type AxisDay,
  type ChartSize,
  type DrawnCurve,
  type Panel,
  type Stop,
} from "@/lib/chart-drawing"
import { chartDay, chartMonth } from "@/lib/dates"
import { formatNumber } from "@/lib/numbers"
import { cn } from "@/lib/utils"

type ChartPlotProps = {
  name: string
  chart: Omit<Chart, "id" | "data">
  data: ChartData
  /** Without the hidden ones. */
  curves: DrawnCurve[]
  size: ChartSize
}

/** The curves or the bars. The pointer, a finger or the arrow keys pick a day. */
export function ChartPlot({ name, chart, data, curves, size }: ChartPlotProps) {
  const { i18n } = useTranslation()
  const { panels, stops } = useMemo(
    () => draw(data, chart, curves, size),
    [data, chart, curves, size]
  )
  const isBar = data.form === "bar"

  const plot = useRef<HTMLDivElement>(null)
  const area = useRef<HTMLDivElement>(null)
  const [day, setDay] = useState<string>()
  // It is not there any more once its curve is hidden.
  const index = stops.findIndex((stop) => stop.day === day)
  const at = stops[index]

  // A finger leaves the screen at once: the day stays until it touches something else.
  useEffect(() => {
    if (!at) return
    const forget = ({ target }: Event) => {
      if (!plot.current?.contains(target as Node)) setDay(undefined)
    }
    document.addEventListener("pointerdown", forget)
    return () => document.removeEventListener("pointerdown", forget)
  }, [at])

  function pick({ clientX }: { clientX: number }) {
    const { left, width } = area.current!.getBoundingClientRect()
    const x = ((clientX - left) / width) * 100
    if (x >= 0 && x <= 100) setDay(stopAt(stops, x)?.day)
  }

  function move(event: KeyboardEvent) {
    const last = stops.length - 1
    const to = {
      ArrowLeft: at ? Math.max(index - 1, 0) : last,
      ArrowDown: at ? Math.max(index - 1, 0) : last,
      ArrowRight: at ? Math.min(index + 1, last) : last,
      ArrowUp: at ? Math.min(index + 1, last) : last,
      Home: 0,
      End: last,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    setDay(stops[to]?.day)
  }

  const rows = at
    ? curves.flatMap(({ curve, color, mark }) => {
        const values = curve.series.flatMap(({ indicator, points }) => {
          const point = points.find((point) => point.day === at.day)
          const isChange = chart.unit === "percent"
          return (point && pointText(point, indicator, isChange, i18n)) ?? []
        })
        return values.length === 0
          ? []
          : [
              {
                key: curve.key,
                value: values.join(", "),
                name: curveName(curve, chart, data, i18n),
                color,
                mark: isBar ? 1 : mark,
              } as const,
            ]
      })
    : []
  const title = at && stepName(at.day, data, i18n)

  return (
    <div
      ref={plot}
      role="slider"
      tabIndex={0}
      aria-label={name}
      aria-valuemin={0}
      aria-valuemax={Math.max(stops.length - 1, 0)}
      aria-valuenow={at ? index : Math.max(stops.length - 1, 0)}
      aria-valuetext={
        at &&
        [title, ...rows.map(({ name, value }) => `${name} ${value}`)].join(", ")
      }
      onKeyDown={move}
      onBlur={() => setDay(undefined)}
      onClick={pick}
      onPointerMove={pick}
      onPointerLeave={({ pointerType }: PointerEvent) =>
        pointerType === "mouse" && setDay(undefined)
      }
      className="relative mt-auto flex touch-pan-y flex-col rounded-md"
    >
      {panels.map((panel, index) => (
        <div key={panel.indicator} className="not-first:mt-3.5">
          {panels.length > 1 && <PanelName {...panel} />}
          <div
            ref={index === 0 ? area : undefined}
            className={cn(
              "relative mt-1.5 ml-(--gutter)",
              panels.length > 1
                ? "h-[calc((var(--plot)-56px)/2)]"
                : "h-(--plot)"
            )}
          >
            <Scale {...panel} />
            {at && !isBar && (
              <i
                style={{ left: `${at.x}%` }}
                className="absolute inset-y-0 border-l border-muted-foreground"
              />
            )}
            {isBar ? (
              <Bars panel={panel} stops={stops} at={at} />
            ) : (
              <Curves panel={panel} at={at} />
            )}
          </div>
        </div>
      ))}
      <Axis days={axisOf(data, stops)} />
      {at && title && rows.length > 0 && (
        <Bubble x={at.x} title={title} rows={rows} isNarrow={size === 6} />
      )}
    </div>
  )
}

function PanelName({ indicator }: Panel) {
  const { t } = useTranslation()
  return (
    <p className="mt-1 mb-1.75 text-hint leading-[1.4] text-muted-foreground">
      {t(`chart.${indicator}`)}
    </p>
  )
}

function Scale({ ticks, goal, unit, isChange }: Panel) {
  const { t, i18n } = useTranslation()

  // Its unit is in the name of the chart, but not for a share.
  const textOf = (value: number) =>
    isChange
      ? changeText(value, i18n)
      : unit === "percent"
        ? valueText(value, unit, i18n)
        : formatNumber(value, i18n.language)

  return (
    <>
      {ticks.map((tick) => (
        <span
          key={tick.value}
          style={{ top: `${tick.y}%` }}
          className={cn(
            "absolute inset-x-0 h-0 border-t",
            // The bars stand on it.
            tick.isBase && "border-pill-empty-deep"
          )}
        >
          <b className="absolute -top-2.25 right-[calc(100%+8px)] text-[12.5px] leading-4.5 font-medium whitespace-nowrap text-muted-foreground tabular-nums">
            {textOf(tick.value)}
          </b>
        </span>
      ))}
      {goal && (
        <span
          style={{ top: `${goal.y}%` }}
          className="absolute inset-x-0 h-0 border-t-[1.5px] border-dashed border-muted-foreground"
        >
          <b className="absolute bottom-0.75 left-0 bg-card pr-1.5 text-[12.5px] leading-4 font-semibold text-muted-foreground">
            {t("chart.goalOf", { value: valueText(goal.value, unit, i18n) })}
          </b>
        </span>
      )}
    </>
  )
}

function Curves({ panel, at }: { panel: Panel; at?: Stop }) {
  return (
    <>
      {panel.lines.map(({ key, color, path }) => (
        <svg
          key={key}
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className={cn(
            "pointer-events-none absolute inset-0 size-full overflow-visible fill-none stroke-(--curve) stroke-2",
            curveClassName[color]
          )}
        >
          <path
            d={path}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      ))}
      {panel.marks.map(({ key, color, mark, marks }) =>
        marks.map(({ day, x, y, isFaint, isShown }) => {
          const isPicked = day === at?.day
          if (!isShown && !isPicked) return null
          return (
            <ChartMark
              key={`${key} ${day}`}
              mark={mark}
              color={color}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={cn(
                "pointer-events-none absolute -translate-1/2 shadow-[0_0_0_2px_var(--card)]",
                isPicked ? "scale-135" : isFaint && "opacity-45"
              )}
            />
          )
        })
      )}
    </>
  )
}

function Bars({
  panel,
  stops,
  at,
}: {
  panel: Panel
  stops: Stop[]
  at?: Stop
}) {
  // 2px between two bars, or less to leave 2px to each of them.
  const count = panel.bars[0]?.length ?? 0
  const gap =
    count > 1
      ? `clamp(0px, calc((100% - ${2 * count}px) / ${count - 1}), 2px)`
      : undefined

  return stops.map(({ day, from, width, isOpen }, index) => (
    <span
      key={day}
      style={{
        left: `${from + width * 0.14}%`,
        width: `${width * 0.72}%`,
        columnGap: gap,
      }}
      className={cn(
        "absolute inset-y-0 flex justify-center",
        day === at?.day && "bg-muted"
      )}
    >
      {panel.bars[index].map(({ top, height, isUnder, color }, k) => (
        <i
          key={k}
          style={{ top: `${top}%`, height: `${height}%` }}
          className={cn(
            "relative max-w-6 flex-1 bg-(--curve)",
            curveClassName[color],
            isUnder ? "rounded-b-[4px]" : "rounded-t-[4px]",
            isOpen && "opacity-50"
          )}
        />
      ))}
    </span>
  ))
}

function Axis({ days }: { days: AxisDay[] }) {
  const { language } = useTranslation().i18n

  return (
    <div className="@container relative mt-1.5 ml-(--gutter) h-5">
      {days.map(({ day, x, as }, index) => (
        <span
          key={day}
          style={{ left: `${x}%` }}
          className={cn(
            "absolute -translate-x-1/2 text-[12.5px] leading-4.5 whitespace-nowrap text-muted-foreground tabular-nums",
            // Without room for all of them, every other one. The last one stays.
            (days.length - index) % 2 === 0 &&
              days.length > 4 &&
              (days.length > 6 && as !== "month"
                ? "@max-[328px]:hidden"
                : "@max-[272px]:hidden")
          )}
        >
          {as === "day"
            ? chartDay(day, language)
            : chartMonth(day, language, as === "year")}
        </span>
      ))}
    </div>
  )
}

/** What a bubble looks like, above a chart. */
export const bubbleClassName =
  "pointer-events-none absolute z-10 grid w-max max-w-82.5 min-w-37.5 gap-0.75 rounded-[10px] border bg-popover px-3 pt-2.25 pb-2.5 text-sm leading-[1.4] shadow-lift [&_b]:font-strong [&_b]:whitespace-nowrap [&_b]:tabular-nums"

type BubbleProps = {
  x: number
  title: string
  rows: (Omit<Parameters<typeof ChartMark>[0], "className" | "style"> & {
    key: string
    value: string
    name: string
  })[]
  isNarrow: boolean
}

/** Beside the line, or in the middle when there is no room: the line says which day it is about. */
function Bubble({ x, title, rows, isNarrow }: BubbleProps) {
  const isRight = x > 72

  return (
    <div
      style={{
        left: isNarrow
          ? "50%"
          : `calc(var(--gutter) + (100% - var(--gutter)) * ${x / 100})`,
      }}
      className={cn(
        bubbleClassName,
        "top-0 -translate-y-1.5 max-md:left-1/2! max-md:max-w-full max-md:-translate-x-1/2",
        isNarrow
          ? "max-w-full -translate-x-1/2"
          : x < 28
            ? "translate-x-3"
            : isRight
              ? "-translate-x-[calc(100%+12px)]"
              : "-translate-x-1/2"
      )}
    >
      <p className="text-hint leading-[1.4] whitespace-nowrap text-muted-foreground">
        {title}
      </p>
      {rows.map(({ key, value, name, mark, color }) => (
        <div
          key={key}
          className="grid grid-cols-[12px_auto_minmax(0,1fr)] items-center justify-items-start gap-2"
        >
          <ChartMark mark={mark} color={color} />
          <b>{value}</b>
          <span className="max-w-full truncate text-muted-foreground">
            {name}
          </span>
        </div>
      ))}
    </div>
  )
}
