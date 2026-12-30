import { HeartPulseIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMyHealthEntries } from "@/api/health"
import {
  copyHealthChart,
  deleteHealthChart,
  refreshMyHealthCharts,
  reorderHealthCharts,
  useMyHealthCharts,
} from "@/api/my-health-charts"
import { BackLink } from "@/components/back-link"
import {
  AddChart,
  ChartDialogs,
  Charts,
  ChartSkeletons,
  ChartTools,
  FirstChart,
  NothingYet,
} from "@/components/chart-page"
import { HealthChartCard } from "@/components/health-chart-card"
import { HealthChartForm } from "@/components/health-chart-form"
import { LoadError } from "@/components/load-error"
import { PageHead } from "@/components/page-head"
import { buttonVariants } from "@/components/ui/button"
import {
  healthChartName,
  healthSettingsOf,
  type HealthChart,
} from "@/lib/health-chart"
import { ADD_LINK, isUpToDate, onPage } from "@/lib/opened"
import { useChartPeriod } from "@/lib/use-chart-display"

/** The charts that the member made from their health entries. Nobody else sees them. */
export function MyHealthChartsPage() {
  const { t, i18n } = useTranslation()
  const [period] = useChartPeriod("health")
  const charts = useMyHealthCharts(period)
  const entries = useMyHealthEntries()
  const isEmpty = entries.data?.total === 0
  const nameOf = (chart: HealthChart) => healthChartName(chart, i18n)
  const total = charts.data?.length ?? 0

  return (
    <>
      <BackLink parent="/me" />
      <PageHead
        title={t("healthStats.title")}
        hint={t("healthStats.text")}
        className="mb-4.5 md:mb-4.5 max-md:*:[a]:w-full"
      >
        {!isEmpty && <AddChart />}
      </PageHead>
      {!isEmpty && total > 0 && (
        <div className="mb-3.5 md:mb-5 md:flex md:items-end md:justify-between md:gap-6 md:border-b">
          <h2 className="flex items-center font-semibold max-md:sr-only md:min-h-11">
            {t("healthStats.charts")}
            <span className="ml-0.75 font-medium text-muted-foreground tabular-nums">
              {`\u00a0${total}`}
            </span>
          </h2>
          <ChartTools area="health" total={total} />
        </div>
      )}
      {isEmpty ? (
        <NothingYet
          title={t("healthStats.emptyTitle")}
          text={t("healthStats.emptyText")}
        >
          <Link
            {...onPage(ADD_LINK, "/me/health", "/me/health/stats")}
            className={buttonVariants()}
          >
            <HeartPulseIcon />
            {t("health.fillFirst")}
          </Link>
        </NothingYet>
      ) : (
        <>
          {charts.error && (
            <LoadError
              error={charts.error}
              onRetry={() => void charts.refetch()}
              className="mb-5"
            />
          )}
          {!charts.data && !charts.error && <ChartSkeletons area="health" />}
          {charts.data &&
            (total === 0 ? (
              <FirstChart text={t("healthChart.addFirstText")} />
            ) : (
              <Charts
                area="health"
                page="/me/health/stats"
                charts={charts.data}
                nameOf={nameOf}
                draw={(chart, how) => (
                  <HealthChartCard chart={chart} data={chart.data} {...how} />
                )}
                copy={(chart, name) =>
                  copyHealthChart(chart.id, {
                    ...healthSettingsOf(chart),
                    name,
                  })
                }
                remove={deleteHealthChart}
                deleteText={t("healthChart.deleteText")}
                refresh={refreshMyHealthCharts}
              />
            ))}
          {charts.data && (
            <ChartDialogs
              charts={charts.data}
              isUpToDate={isUpToDate(charts)}
              nameOf={nameOf}
              period={period}
              Form={HealthChartForm}
              reorder={reorderHealthCharts}
              refresh={refreshMyHealthCharts}
            />
          )}
        </>
      )}
    </>
  )
}
