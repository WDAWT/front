import { useTranslation } from "react-i18next"

import {
  copyChart,
  deleteChart,
  refreshMyCharts,
  reorderCharts,
  useMyCharts,
} from "@/api/my-charts"
import { ChartCard } from "@/components/chart-card"
import { ChartForm } from "@/components/chart-form"
import {
  AddChart,
  ChartDialogs,
  Charts,
  ChartSkeletons,
  ChartTools,
  FirstChart,
} from "@/components/chart-page"
import { LeaveQuestion } from "@/components/leave-question"
import { LoadError } from "@/components/load-error"
import { MyExercises } from "@/components/my-exercises"
import {
  chartName,
  settingsOf,
  withNames,
  type Chart,
  type Period,
} from "@/lib/chart"
import { EXERCISES_LINK, isUpToDate, useOpenOnPage } from "@/lib/opened"
import { useChartPeriod } from "@/lib/use-chart-display"
import { MyProgress } from "@/pages/my-progress"

/** The charts that the member made from their validated workouts. */
export function MyChartsPage() {
  const [period] = useChartPeriod("training")
  const charts = useMyCharts(period)
  const total = charts.data?.length ?? 0

  return (
    <MyProgress
      action={<AddChart />}
      tools={total > 0 && <ChartTools area="training" total={total} />}
    >
      {charts.error && (
        <LoadError
          error={charts.error}
          onRetry={() => void charts.refetch()}
          className="mb-5"
        />
      )}
      {charts.data ? (
        <MyCharts
          charts={charts.data}
          period={period}
          isUpToDate={isUpToDate(charts)}
        />
      ) : (
        !charts.error && <ChartSkeletons area="training" />
      )}
    </MyProgress>
  )
}

type MyChartsProps = {
  charts: Chart[]
  period: Period
  isUpToDate: boolean
}

function MyCharts({ charts, period, isUpToDate }: MyChartsProps) {
  const { t, i18n } = useTranslation()
  const open = useOpenOnPage()
  const named = withNames(charts, i18n)
  const nameOf = (chart: Chart) => chartName(chart, chart.data.form, i18n)

  return (
    <>
      {charts.length === 0 ? (
        <FirstChart text={t("chart.addFirstText")} />
      ) : (
        <Charts
          area="training"
          page="/me/progress"
          charts={named}
          nameOf={nameOf}
          draw={(chart, how) => (
            <ChartCard
              chart={chart}
              data={chart.data}
              period={period}
              onPickMuscles={() => open(EXERCISES_LINK, "/me/progress")}
              {...how}
            />
          )}
          copy={(chart, name) =>
            copyChart(chart.id, { ...settingsOf(chart), name })
          }
          remove={deleteChart}
          deleteText={t("chart.deleteText")}
          refresh={refreshMyCharts}
        />
      )}
      <ChartDialogs
        charts={charts}
        isUpToDate={isUpToDate}
        nameOf={({ id }) => nameOf(named.find((chart) => chart.id === id)!)}
        period={period}
        Form={ChartForm}
        reorder={reorderCharts}
        refresh={refreshMyCharts}
      >
        {({ parameters, close, setHasChanges, question }) => (
          <MyExercises
            isOpen={parameters.has("exercises")}
            onClose={close}
            onChange={setHasChanges}
          >
            <LeaveQuestion question={question} />
          </MyExercises>
        )}
      </ChartDialogs>
    </>
  )
}
