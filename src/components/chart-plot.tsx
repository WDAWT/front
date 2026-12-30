import { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { Plot } from "@/components/plot"
import {
  changeText,
  curveName,
  pointText,
  stepName,
  valueText,
  type Chart,
  type ChartData,
} from "@/lib/chart"
import { draw, type ChartSize, type DrawnCurve } from "@/lib/chart-drawing"
import { formatNumber } from "@/lib/numbers"

type ChartPlotProps = {
  name: string
  chart: Omit<Chart, "id" | "data">
  data: ChartData
  /** Without the hidden ones. */
  curves: DrawnCurve[]
  size: ChartSize
}

/** What was lifted, as curves or bars. */
export function ChartPlot({ name, chart, data, curves, size }: ChartPlotProps) {
  const { t, i18n } = useTranslation()
  const drawing = useMemo(
    () => draw(data, chart, curves, size),
    [data, chart, curves, size]
  )
  const { panels } = drawing

  return (
    <Plot
      name={name}
      time={data}
      drawing={drawing}
      size={size}
      words={panels.map(({ indicator, unit, isChange }) => ({
        name: panels.length > 1 ? t(`chart.${indicator}`) : undefined,
        // Its unit is in the name of the chart, but not for a share.
        tickText: (value) =>
          isChange
            ? changeText(value, i18n)
            : unit === "percent"
              ? valueText(value, unit, i18n)
              : formatNumber(value, i18n.language),
        goalText: (value) =>
          t("chart.goalOf", { value: valueText(value, unit, i18n) }),
      }))}
      titleOf={(day) => stepName(day, data, i18n)}
      rowsOf={(day) =>
        curves.flatMap(({ curve, color, mark }) => {
          const values = curve.series.flatMap(({ indicator, points }) => {
            const point = points.find((point) => point.day === day)
            const isChange = chart.unit === "percent"
            return (point && pointText(point, indicator, isChange, i18n)) ?? []
          })
          return values.length === 0
            ? []
            : {
                key: curve.key,
                value: values.join(", "),
                name: curveName(curve, chart, data, i18n),
                color,
                mark: data.form === "bar" ? 1 : mark,
              }
        })
      }
    />
  )
}
