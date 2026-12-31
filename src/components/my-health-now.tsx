import { HeartPulseIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import {
  useHealthPeriods,
  useMyHealthEntries,
  type HealthEntry,
  type HealthPeriod,
} from "@/api/health"
import { HealthScores } from "@/components/health-scores"
import { LoadError } from "@/components/load-error"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { entryName, summaryText } from "@/lib/health"
import { ADD_LINK, entryLink, onPage } from "@/lib/opened"
import { cn } from "@/lib/utils"

type MyHealthNowProps = {
  /** The day in Paris. */
  today: string
}

/** Your entry of today, or of this week. */
export function MyHealthNow({ today }: MyHealthNowProps) {
  const { t } = useTranslation()
  const periods = useHealthPeriods(today)
  const entries = useMyHealthEntries()
  const total = entries.data?.total
  const now = periods.data?.items[0]
  const error = periods.error ?? entries.error

  return (
    <Card>
      <div
        className={cn(
          "-mt-2 -mr-2.5 mb-1 flex items-center justify-between gap-3",
          // The place of the link, while it is not there yet.
          total !== 0 && "min-h-10"
        )}
      >
        <CardTitle className="mb-0">{t("health.title")}</CardTitle>
        {Boolean(total) && (
          <Link
            to="/me/health"
            className={buttonVariants({ variant: "link", size: "sm" })}
          >
            {t("health.myEntries")}
          </Link>
        )}
      </div>
      {error && (
        <LoadError
          error={error}
          onRetry={() =>
            void Promise.all([periods.refetch(), entries.refetch()])
          }
        />
      )}
      {now?.entry ? (
        <Filled entry={now.entry} today={today} />
      ) : (
        periods.data &&
        total !== undefined && (
          <Missing period={periods.data.period} isFirst={total === 0} />
        )
      )}
      {!error && (periods.isPending || entries.isPending) && !now?.entry && (
        <div aria-hidden="true" className="grid gap-3">
          <Skeleton className="h-5 w-4/5" />
          <Skeleton className="h-11 w-full" />
        </div>
      )}
    </Card>
  )
}

function Filled({ entry, today }: { entry: HealthEntry; today: string }) {
  const { i18n } = useTranslation()

  return (
    <Link
      {...onPage(entryLink(entry.id), "/me/health", "/")}
      className="grid gap-3"
    >
      <div>
        <b>{entryName(entry, i18n, today)}</b>
        <span className="block text-sm text-muted-foreground">
          {summaryText(entry, i18n)}
        </span>
      </div>
      <HealthScores entry={entry} />
    </Link>
  )
}

type MissingProps = {
  period: HealthPeriod
  /** Nothing was ever filled in: says what it is about. */
  isFirst: boolean
}

function Missing({ period, isFirst }: MissingProps) {
  const { t } = useTranslation()
  const missing =
    period === "day" ? "health.missingToday" : "health.missingThisWeek"

  return (
    <>
      <p className="mb-3.5 text-sm text-muted-foreground">
        {t(isFirst ? "health.intro" : missing)}
      </p>
      <Link
        {...onPage(ADD_LINK, "/me/health", "/")}
        className={cn(buttonVariants({ variant: "outline" }), "w-full")}
      >
        <HeartPulseIcon />
        {t(isFirst ? "health.fillFirst" : "health.fill")}
      </Link>
    </>
  )
}
