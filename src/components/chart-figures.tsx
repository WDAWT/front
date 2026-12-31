import { useTranslation } from "react-i18next"

import { Figures } from "@/components/figures"
import {
  curveName,
  pointText,
  stepName,
  usualText,
  weekName,
  type Chart,
  type ChartData,
} from "@/lib/chart"
import { nearDay } from "@/lib/dates"
import { formatNumber } from "@/lib/numbers"
import { lowerFirst } from "@/lib/text"

type ChartFiguresProps = {
  chart: Omit<Chart, "id" | "data">
  data: ChartData
}

/** Everything that a chart draws, in a table, from the newest to the oldest. */
export function ChartFigures({ chart, data }: ChartFiguresProps) {
  const { t, i18n } = useTranslation()
  const { language } = i18n
  if (data.week) return <WeekFigures data={data} week={data.week} />

  const { curves, by, ends_on } = data
  const hasTwo = chart.indicators.length > 1
  const columns = curves.flatMap((curve) => {
    const name = curveName(curve, chart, data, i18n)
    return curve.series.map(({ indicator, points }) => ({
      key: `${curve.key} ${indicator}`,
      name: !hasTwo
        ? name
        : curves.length === 1
          ? t(`chart.${indicator}`)
          : t("chart.figureOf", {
              curve: name,
              indicator: lowerFirst(t(`chart.${indicator}`)),
            }),
      indicator,
      points: new Map(points.map((point) => [point.day, point])),
    }))
  })
  const days = [
    ...new Set(columns.flatMap(({ points }) => [...points.keys()])),
  ].sort()

  return (
    <Figures
      heads={[
        t(
          (
            {
              session: "chart.whenSession",
              week: "chart.whenWeek",
              month: "chart.whenMonth",
            } as const
          )[by]
        ),
        ...columns.map(({ name }) => name),
      ]}
      rows={days.reverse().map((day) => ({
        name:
          by === "session"
            ? nearDay(day, language, ends_on)
            : stepName(day, data, i18n),
        cells: columns.map(({ indicator, points }) => {
          const point = points.get(day)
          const isChange = chart.unit === "percent"
          return (point && pointText(point, indicator, isChange, i18n)) ?? "–"
        }),
      }))}
    />
  )
}

function WeekFigures({
  data,
  week,
}: {
  data: ChartData
  week: NonNullable<ChartData["week"]>
}) {
  const { t, i18n } = useTranslation()

  return (
    <Figures
      heads={[
        t("muscle.title"),
        weekName(week.starts_on, data.ends_on, i18n),
        usualText(data.period, i18n),
      ]}
      rows={week.muscles.map(({ muscle, sets, usual_sets }) => ({
        name: t(`muscle.${muscle}`),
        cells: [
          `${sets}`,
          usual_sets === null
            ? "–"
            : formatNumber(usual_sets, i18n.language, {
                maximumFractionDigits: 1,
              }),
        ],
      }))}
    />
  )
}
