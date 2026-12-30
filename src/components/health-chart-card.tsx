import type { i18n as I18n } from "i18next"
import { useMemo, useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import {
  ChartFrame,
  chartNoteClassName,
  Legend,
  NothingToDraw,
} from "@/components/chart-frame"
import { Figures } from "@/components/figures"
import { Plot, type PanelWords } from "@/components/plot"
import type { ChartSize } from "@/lib/chart-drawing"
import {
  CURVE_NAMES,
  drawnHealth,
  healthChartName,
  healthChartNote,
  healthChartText,
  healthDays,
  healthEmptyReason,
  healthPanels,
  healthPointText,
  healthRowName,
  healthStepName,
  healthTickText,
  healthValueText,
  lastText,
  panelName,
  precisionOf,
  type DrawnHealthCurve,
  type HealthChart,
  type HealthChartData,
} from "@/lib/health-chart"
import {
  drawHealth,
  healthTime,
  type HealthPanel,
} from "@/lib/health-chart-drawing"

type Shown = Omit<HealthChart, "id" | "data">

type HealthChartCardProps = {
  chart: Shown
  data: HealthChartData
  size: ChartSize
  /** On the right of its name. */
  tools?: ReactNode
  /** The figures, instead of the drawing. */
  isTable?: boolean
}

/** A chart only draws: every number comes from the API. */
export function HealthChartCard({
  chart,
  data,
  size,
  tools,
  isTable,
}: HealthChartCardProps) {
  const { t, i18n } = useTranslation()
  const [hidden, setHidden] = useState<string[]>([])
  const drawn = useMemo(
    () => drawnHealth(data.curves, chart.colors),
    [data.curves, chart.colors]
  )
  const isBar = chart.form === "bar"
  // The bars of a single curve have no button to show them again.
  const isAlone = isBar && drawn.length === 1
  const seen = useMemo(
    () =>
      isAlone
        ? drawn
        : drawn.filter(({ curve }) => !hidden.includes(curve.indicator)),
    [drawn, hidden, isAlone]
  )

  const name = healthChartName(chart, i18n)
  const reason = healthEmptyReason(data)
  const note = reason ? undefined : healthChartNote(data, chart.form)
  const precision = precisionOf(data)

  return (
    <ChartFrame
      name={name}
      text={healthChartText(chart, data, i18n)}
      size={size}
      hasSeveral={healthPanels(data.curves, chart.unit).length > 1}
      tools={tools}
    >
      {reason ? (
        <NothingToDraw>
          <p className="max-w-[34ch]">{t(reason)}</p>
        </NothingToDraw>
      ) : (
        <>
          {!isAlone && (
            <Legend
              items={drawn.map(({ curve, color, mark }) => ({
                key: curve.indicator,
                name: t(CURVE_NAMES[curve.indicator]),
                color,
                mark: isBar ? 1 : mark,
                // A bar says it itself.
                ...(!isBar && lastText(curve, chart.unit, precision, i18n)),
              }))}
              hidden={hidden}
              onChange={setHidden}
            />
          )}
          {isTable ? (
            <HealthFigures chart={chart} data={data} />
          ) : (
            <HealthPlot
              name={name}
              chart={chart}
              data={data}
              curves={seen}
              size={size}
            />
          )}
        </>
      )}
      {note && <p className={chartNoteClassName}>{t(note)}</p>}
    </ChartFrame>
  )
}

type HealthPlotProps = {
  name: string
  chart: Shown
  data: HealthChartData
  /** Without the hidden ones. */
  curves: DrawnHealthCurve[]
  size: ChartSize
}

/** One scale for each unit, over the same days. */
function HealthPlot({ name, chart, data, curves, size }: HealthPlotProps) {
  const { t, i18n } = useTranslation()
  const drawing = useMemo(
    () => drawHealth(data, chart, curves, size),
    [data, chart, curves, size]
  )
  // A scale keeps its name when the others are hidden: nothing else says its unit.
  const hasNames = healthPanels(data.curves, chart.unit).length > 1
  const precision = precisionOf(data)

  return (
    <Plot
      name={name}
      time={healthTime(data, chart.form)}
      drawing={drawing}
      size={size}
      words={drawing.panels.map((panel) => ({
        ...wordsOf(panel, chart.unit, i18n),
        name: hasNames ? panelName(panel.indicators, i18n) : undefined,
      }))}
      titleOf={(day) => healthStepName(day, data, i18n)}
      rowsOf={(day) =>
        curves.flatMap(({ curve: { indicator, points }, color, mark }) => {
          const point = points.find((point) => point.day === day)
          const value =
            point &&
            healthPointText(point, indicator, chart.unit, precision, i18n)
          return value === undefined
            ? []
            : {
                key: indicator,
                value,
                name: t(CURVE_NAMES[indicator]),
                color,
                mark: chart.form === "bar" ? 1 : mark,
              }
        })
      }
    />
  )
}

function wordsOf(
  { indicators: [indicator] }: HealthPanel,
  unit: HealthChart["unit"],
  i18n: I18n
): PanelWords {
  return {
    tickText: (value) => healthTickText(value, indicator, unit, i18n),
    goalText: (value) =>
      i18n.t("chart.goalOf", {
        value: healthValueText(value, indicator, "typed", i18n),
      }),
  }
}

type HealthFiguresProps = { chart: Shown; data: HealthChartData }

/** Everything that a chart draws, in a table, from the newest to the oldest. */
function HealthFigures({ chart, data }: HealthFiguresProps) {
  const { t, i18n } = useTranslation()
  const { curves, by } = data
  const precision = precisionOf(data)

  return (
    <Figures
      heads={[
        t(
          (
            {
              entry: "healthChart.whenEntry",
              week: "chart.whenWeek",
              month: "chart.whenMonth",
            } as const
          )[by]
        ),
        ...curves.map(({ indicator }) => t(CURVE_NAMES[indicator])),
      ]}
      totals={(["average", "lowest", "highest"] as const).map((name) => ({
        name: t(`healthChart.${name}`),
        cells: curves.map(({ indicator, [name]: value }) =>
          value === null
            ? "–"
            : healthValueText(
                value,
                indicator,
                // The lowest and the highest were typed.
                name === "average" ? "average" : "typed",
                i18n
              )
        ),
      }))}
      rows={healthDays(curves)
        .reverse()
        .map((day) => ({
          name: healthRowName(day, data, i18n),
          cells: curves.map(({ indicator, points }) => {
            const point = points.find((point) => point.day === day)
            if (!point) return "–"
            return chart.unit === "percent"
              ? (healthPointText(
                  point,
                  indicator,
                  "percent",
                  precision,
                  i18n
                ) ?? "–")
              : healthValueText(point.value, indicator, precision, i18n)
          }),
        }))}
    />
  )
}
