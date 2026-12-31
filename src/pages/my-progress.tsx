import { DumbbellIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMyCharts } from "@/api/my-charts"
import { useMyWorkoutLogs } from "@/api/my-workout-logs"
import { BackLink } from "@/components/back-link"
import { NothingYet } from "@/components/chart-page"
import { PageHead } from "@/components/page-head"
import { PageTabs } from "@/components/page-tabs"
import { buttonVariants } from "@/components/ui/button"
import { useChartPeriod } from "@/lib/use-chart-display"

type MyProgressProps = {
  /** On the right of the title. */
  action?: ReactNode
  /** On the right of the tabs. */
  tools?: ReactNode
  children: ReactNode
}

/** Your charts, or every workout that you validated: what is around both tabs. */
export function MyProgress({ action, tools, children }: MyProgressProps) {
  const { t } = useTranslation()
  const [period] = useChartPeriod("training")
  const { data: charts } = useMyCharts(period)
  const logs = useMyWorkoutLogs()
  const isEmpty = logs.data?.total === 0

  return (
    <>
      <BackLink parent="/me" />
      <PageHead
        title={t("progress.title")}
        hint={t("progress.text")}
        className="mb-4.5 md:mb-4.5 max-md:*:[a]:w-full"
      >
        {!isEmpty && action}
      </PageHead>
      <PageTabs
        isWide
        label={t("progress.tabs")}
        tabs={[
          {
            path: "/me/progress",
            name: t("progress.charts"),
            // Without anything validated, they have nothing to draw.
            count: isEmpty ? 0 : charts?.length,
          },
          {
            path: "/me/progress/history",
            name: t("progress.history"),
            count: logs.data?.total,
          },
        ]}
      >
        {!isEmpty && tools}
      </PageTabs>
      {isEmpty ? (
        <NothingYet
          title={t("progress.emptyTitle")}
          text={t("progress.emptyText")}
        >
          <Link to="/me/workouts" className={buttonVariants()}>
            <DumbbellIcon />
            {t("progress.seeWorkouts")}
          </Link>
        </NothingYet>
      ) : (
        children
      )}
    </>
  )
}
