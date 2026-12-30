import type { i18n as I18n } from "i18next"
import { useMemo, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { useChartData } from "@/api/my-charts"
import { ChartFigures } from "@/components/chart-figures"
import {
  ChartFrame,
  chartNoteClassName,
  Legend,
  NothingToDraw,
  type LegendItem,
} from "@/components/chart-frame"
import { ChartPlot } from "@/components/chart-plot"
import { ChartWeek } from "@/components/chart-week"
import { LoadError } from "@/components/load-error"
import { Button } from "@/components/ui/button"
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
  type Color,
  type Period,
} from "@/lib/chart"
import type { ChartSize, DrawnCurve } from "@/lib/chart-drawing"
import { addDays } from "@/lib/dates"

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
    <ChartFrame
      name={name}
      text={chartText(chart, data, i18n)}
      size={size}
      hasSeveral={chart.indicators.length > 1}
      tools={tools}
    >
      {isPast && past.error && (
        <LoadError
          error={past.error}
          onRetry={() => void past.refetch()}
          className="mb-3"
        />
      )}
      {reason ? (
        <NothingToDraw>
          <p className="max-w-[34ch]">{t(reason)}</p>
          {reason === "chart.sayMuscles" && onPickMuscles && (
            <Button variant="outline" onClick={onPickMuscles}>
              {t("chart.pickMuscles")}
            </Button>
          )}
        </NothingToDraw>
      ) : (
        <>
          {!data.week && !isAlone && (
            <Legend
              items={legendOf(drawn, chart, data, i18n)}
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
        <p className={chartNoteClassName}>
          {note}{" "}
          {hasMissing && onPickMuscles && (
            <Button variant="link" onClick={onPickMuscles}>
              {t("chart.pickThem")}
            </Button>
          )}
        </p>
      )}
    </ChartFrame>
  )
}

/** Every curve, with where it is now. A bar says it itself. */
const legendOf = (
  curves: DrawnCurve[],
  chart: ChartCardProps["chart"],
  data: ChartData,
  i18n: I18n
): LegendItem[] =>
  curves.map(({ curve, color, mark }) => {
    const item = {
      key: curve.key,
      name: curveName(curve, chart, data, i18n),
      color,
    }
    if (data.form === "bar") return { ...item, mark: 1 }

    const { series } = curve
    const isChange = chart.unit === "percent"
    const last = series.flatMap(({ indicator, points }) => {
      const point = points.at(-1)
      if (!point) return []
      if (!isChange) return figureText(point.value, indicator, i18n)
      return point.change === null ? [] : changeText(point.change, i18n)
    })
    const [{ indicator, points }] = series
    return {
      ...item,
      mark,
      value: last.join(", "),
      gain:
        !isChange && series.length === 1
          ? gainText(points, indicator, i18n)
          : undefined,
    }
  })
