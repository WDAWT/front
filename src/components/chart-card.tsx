import { ChartLineIcon } from "lucide-react"
import { useMemo, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { useChartData } from "@/api/my-charts"
import { ChartFigures } from "@/components/chart-figures"
import { ChartMark } from "@/components/chart-mark"
import { ChartPlot } from "@/components/chart-plot"
import { ChartWeek } from "@/components/chart-week"
import { LoadError } from "@/components/load-error"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  changeText,
  chartName,
  chartNote,
  chartText,
  colorsOf,
  curveName,
  emptyReason,
  figureText,
  gainText,
  settingsOf,
  type Chart,
  type ChartData,
  type Period,
} from "@/lib/chart"
import type { ChartSize, DrawnCurve } from "@/lib/chart-drawing"
import type { Color } from "@/lib/chart"
import { addDays } from "@/lib/dates"
import { cn } from "@/lib/utils"

type ChartCardProps = {
  chart: Omit<Chart, "id" | "data">
  data: ChartData
  /** The one of the page, for a chart that has none of its own. */
  period: Period
  size: ChartSize
  /** On the right of its name. */
  tools?: ReactNode
  /** The figures, instead of the drawing. */
  isTable?: boolean
  /** Opens the exercises, to pick their muscles. */
  onPickMuscles?: () => void
}

/** A chart only draws: every number comes from the API. */
export function ChartCard({
  chart,
  data: saved,
  period,
  size,
  tools,
  isTable,
  onPickMuscles,
}: ChartCardProps) {
  const { t, i18n } = useTranslation()

  // Another week than this one is not among the charts of the page.
  const [week, setWeek] = useState<string>()
  const isPast = saved.week !== null && week !== undefined
  const past = useChartData(
    isPast ? settingsOf(chart) : undefined,
    period,
    week
  )
  const data = (isPast && past.data?.week && past.data) || saved

  function moveWeek(weeks: number) {
    // Several clicks are faster than their answers.
    const from = past.isFetching && week ? week : data.week!.starts_on
    const to = addDays(from, 7 * weeks)
    if (to <= data.ends_on) setWeek(to)
  }

  const [hidden, setHidden] = useState<string[]>([])
  const { curves } = data
  const drawn = useMemo(() => {
    const colors = colorsOf(curves, chart.colors)
    return curves.map((curve, index) => ({
      curve,
      color: colors[index],
      mark: (index + 1) as Color,
    }))
  }, [curves, chart.colors])
  const isAlone = data.form === "bar" && curves.length === 1
  const seen = useMemo(
    // The bars of a single curve have no button to show them again.
    () =>
      isAlone
        ? drawn
        : drawn.filter(({ curve }) => !hidden.includes(curve.key)),
    [drawn, hidden, isAlone]
  )

  const name = chartName(chart, data.form, i18n)
  const reason = emptyReason(data)
  const note = reason ? undefined : chartNote(data, i18n)
  const hasMissing = data.exercises_without_muscle.length > 0

  return (
    <Card
      role="group"
      aria-label={name}
      className={cn(
        "flex flex-col px-3.5 pt-3 pb-2.5 [--gutter:42px] md:px-4 md:pt-3.5 md:pb-3 md:[--gutter:46px]",
        heightOf(size, chart.indicators.length > 1)
      )}
    >
      <header className="-mr-2.5 mb-1 flex items-start">
        <div className="min-w-0 flex-1">
          <h3 className="text-heading font-strong wrap-anywhere">{name}</h3>
          <p className="text-sm leading-[1.45] wrap-anywhere text-muted-foreground">
            {chartText(chart, data, i18n)}
          </p>
        </div>
        {tools}
      </header>
      {isPast && past.error && (
        <LoadError
          error={past.error}
          onRetry={() => void past.refetch()}
          className="mb-3"
        />
      )}
      {reason ? (
        <Nothing>
          <p className="max-w-[34ch]">{t(reason)}</p>
          {reason === "chart.sayMuscles" && onPickMuscles && (
            <Button variant="outline" onClick={onPickMuscles}>
              {t("chart.pickMuscles")}
            </Button>
          )}
        </Nothing>
      ) : (
        <>
          {!data.week && !isAlone && (
            <Legend
              chart={chart}
              data={data}
              curves={drawn}
              hidden={hidden}
              onChange={setHidden}
            />
          )}
          {isTable ? (
            <ChartFigures chart={chart} data={data} />
          ) : data.week ? (
            <ChartWeek
              name={name}
              chart={chart}
              data={data}
              week={data.week}
              size={size}
              onMove={moveWeek}
            />
          ) : (
            <ChartPlot
              name={name}
              chart={chart}
              data={data}
              curves={seen}
              size={size}
            />
          )}
        </>
      )}
      {note && (
        <p className="mt-1.5 text-hint text-muted-foreground">
          {note}{" "}
          {hasMissing && onPickMuscles && (
            <Button variant="link" onClick={onPickMuscles}>
              {t("chart.pickThem")}
            </Button>
          )}
        </p>
      )}
    </Card>
  )
}

/** The height of a drawing follows the window, so that as many as asked fit on the screen. */
function heightOf(size: ChartSize, hasTwo: boolean): string {
  switch (size) {
    case 1:
      return "[--plot:400px] md:[--plot:clamp(280px,100vh-456px,620px)]"
    case 2:
      return cn(
        "md:[--plot:clamp(260px,100vh-486px,560px)]",
        hasTwo ? "[--plot:262px]" : "[--plot:190px]"
      )
    case 3:
      return hasTwo ? "[--plot:190px]" : "[--plot:118px]"
    case 4:
      return "[--plot:clamp(140px,(100vh-616px)/2,240px)]"
    case 6:
      return "[--plot:clamp(130px,(100vh-656px)/2,220px)]"
    case "preview":
      return cn(
        "md:[--plot:250px]",
        hasTwo ? "[--plot:220px]" : "[--plot:170px]"
      )
  }
}

type LegendProps = {
  chart: Omit<Chart, "id" | "data">
  data: ChartData
  curves: DrawnCurve[]
  hidden: string[]
  onChange: (hidden: string[]) => void
}

/** One button for each curve, with where it is now. */
function Legend({ chart, data, curves, hidden, onChange }: LegendProps) {
  const { t, i18n } = useTranslation()
  const isBar = data.form === "bar"
  const isChange = chart.unit === "percent"

  return (
    <div className="-mx-1.75 mb-1.5 flex flex-wrap gap-x-1">
      {curves.map(({ curve, color, mark }) => {
        const { key, series } = curve
        const isOn = !hidden.includes(key)
        const last = series.flatMap(({ indicator, points }) => {
          const point = points.at(-1)
          if (!point) return []
          if (!isChange) return figureText(point.value, indicator, i18n)
          return point.change === null ? [] : changeText(point.change, i18n)
        })
        const [{ indicator, points }] = series
        const gain =
          !isChange && series.length === 1 && gainText(points, indicator, i18n)
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isOn}
            title={t(isOn ? "chart.hide" : "chart.show")}
            onClick={() =>
              onChange(
                isOn
                  ? [...hidden, key]
                  : hidden.filter((other) => other !== key)
              )
            }
            className={cn(
              "inline-flex min-h-7.5 items-center gap-1.75 rounded-photo px-1.75 text-left text-sm leading-[1.3] hover:bg-muted",
              !isOn && "text-muted-foreground line-through"
            )}
          >
            <ChartMark mark={isBar ? 1 : mark} color={color} isOff={!isOn} />
            <span className="wrap-anywhere">
              {curveName(curve, chart, data, i18n)}
            </span>
            {!isBar && (
              <b className="font-strong tabular-nums">{last.join(", ")}</b>
            )}
            {!isBar && gain && (
              <span className="text-hint leading-[1.3] text-muted-foreground tabular-nums">
                {gain}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

function Nothing({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(var(--plot)+32px)] flex-1 place-content-center justify-items-center gap-2.5 p-5 text-center text-muted-foreground">
      <ChartLineIcon className="size-7.5 stroke-[1.4]" />
      {children}
    </div>
  )
}
