import { DumbbellIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMyCharts } from "@/api/my-charts"
import { useMyWorkoutLogs } from "@/api/my-workout-logs"
import { BackLink } from "@/components/back-link"
import { PageHead } from "@/components/page-head"
import { PageTabs } from "@/components/page-tabs"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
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
  const [period] = useChartPeriod()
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
      {isEmpty ? <NothingYet /> : children}
    </>
  )
}

/** Where the curves start: with a first workout. */
function NothingYet() {
  const { t } = useTranslation()

  return (
    <Card className="grid justify-items-start gap-5">
      <svg
        aria-hidden="true"
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="h-30 w-full overflow-visible border-b py-2.5"
      >
        <path
          d="M0 34L14 31 28 32 42 24 56 25 70 15 84 13 100 4"
          vectorEffect="non-scaling-stroke"
          className="fill-none stroke-pill-empty-deep stroke-[2.5] [stroke-dasharray:1_7] [stroke-linecap:round]"
        />
      </svg>
      <div>
        <h2 className="text-xl font-strong">{t("progress.emptyTitle")}</h2>
        <p className="mt-1.5 max-w-[56ch] text-muted-foreground">
          {t("progress.emptyText")}
        </p>
      </div>
      <Link to="/me/workouts" className={buttonVariants()}>
        <DumbbellIcon />
        {t("progress.seeWorkouts")}
      </Link>
    </Card>
  )
}
