import { DumbbellIcon, TrophyIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMyWorkoutLogs } from "@/api/my-workout-logs"
import { LoadError } from "@/components/load-error"
import { OpenedLog, OpenedLogForm } from "@/components/opened-log"
import { ShowMore } from "@/components/show-more"
import { TaskStrip } from "@/components/task-glyph"
import { QuietSelect } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { dayOf, monthName, nearDay } from "@/lib/dates"
import { byMonth, capsOfDone, workedText, type WorkoutLog } from "@/lib/log"
import { logLink, useOpened } from "@/lib/opened"
import { useKept } from "@/lib/use-kept"
import { useLatest } from "@/lib/use-latest"
import { useNow } from "@/lib/use-now"
import { useSavedLog } from "@/lib/use-opened-log"
import { MyProgress } from "@/pages/my-progress"

/** Every workout that you validated, from the newest to the oldest. */
export function MyHistoryPage() {
  const { t } = useTranslation()
  const [asked, setAsked] = useKept<string>("workout", "")
  const all = useMyWorkoutLogs()
  // The last one of this name can have been deleted.
  const name = all.data?.workoutNames.includes(asked) ? asked : ""
  const logs = useMyWorkoutLogs(name || undefined)
  // The list stays while another one loads.
  const shown = useLatest(logs.data)
  const names = all.data?.workoutNames ?? []

  return (
    <MyProgress
      tools={
        names.length > 1 && (
          <QuietSelect
            icon={DumbbellIcon}
            place="self-start max-md:-ml-2.25 md:-mr-1 md:pb-1.5 md:self-auto"
            aria-label={t("log.filter")}
            value={name}
            onValueChange={(value) => setAsked(value as string)}
          >
            <option value="">{t("log.allWorkouts")}</option>
            {names.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </QuietSelect>
        )
      }
    >
      {logs.error && !logs.isFetchNextPageError && (
        <LoadError
          error={logs.error}
          onRetry={() => void logs.refetch()}
          className="mb-5"
        />
      )}
      {!shown && !logs.error && <ListSkeleton />}
      {shown && <History logs={shown.items} />}
      <ShowMore query={logs} className="mt-5">
        {t("log.showOlder")}
      </ShowMore>
      <Opened known={shown?.items ?? []} />
    </MyProgress>
  )
}

function History({ logs }: { logs: WorkoutLog[] }) {
  const { i18n } = useTranslation()

  return byMonth(logs).map(({ month, logs }) => (
    <section key={month} className="group">
      <h2 className="mt-6.5 mb-2.5 text-[16px] leading-[1.3] font-strong tracking-[-0.012em] group-first-of-type:mt-0">
        {monthName(month, i18n.language)}
      </h2>
      <ul className="rounded-card border bg-card">
        {logs.map((log) => (
          <li key={log.id} className="group/item">
            <LogLine log={log} />
          </li>
        ))}
      </ul>
    </section>
  ))
}

/** On a phone, the day and the sets are above the name. */
function LogLine({ log }: { log: WorkoutLog }) {
  const { t, i18n } = useTranslation()
  const { workout_name, done_on, records, set_count, tasks } = log

  return (
    <Link
      {...logLink(log.id)}
      className="group/line grid min-h-16.5 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 border-t px-3.5 py-2.75 group-first/item:border-t-0 md:grid-cols-[124px_minmax(0,1fr)_auto_96px] md:gap-x-5 md:gap-y-1 md:px-4.5 md:py-2.5"
    >
      <span className="text-muted-foreground tabular-nums max-md:text-sm">
        {nearDay(done_on, i18n.language)}
      </span>
      <span className="min-w-0 max-md:col-span-full max-md:row-start-2">
        <span className="flex items-center gap-2.25">
          <b className="font-strong wrap-anywhere underline-offset-3 group-hover/line:underline">
            {workout_name}
          </b>
          {records.length > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1.25 text-sm font-semibold text-accent-foreground">
              <TrophyIcon className="size-3.75" />
              {t("log.recordCount", { count: records.length })}
            </span>
          )}
        </span>
        <span className="block text-sm leading-[1.45] text-muted-foreground max-md:truncate">
          {workedText(log, i18n)}
        </span>
      </span>
      <TaskStrip
        size="md"
        tasks={tasks.map(({ method, exercises }) =>
          capsOfDone(method, exercises)
        )}
        className="max-md:hidden"
      />
      <span className="text-right font-semibold whitespace-nowrap tabular-nums max-md:text-sm">
        {t("task.setCount", { count: set_count })}
      </span>
    </Link>
  )
}

/** What the address opens above the page: a validated workout, or its form. */
function Opened({ known }: { known: WorkoutLog[] }) {
  const opened = useOpened()
  const id = opened.parameters.get("log")
  const { saved, say } = useSavedLog(id)
  const today = dayOf(useNow())
  const logs = { known, today, editName: "edit" } as const

  return (
    <>
      <OpenedLog
        {...logs}
        id={id}
        saved={saved}
        onClose={opened.close}
        onDeleted={opened.closeSaved}
      />
      <OpenedLogForm {...logs} opened={opened} onSaved={say} />
    </>
  )
}

function ListSkeleton() {
  return (
    <div aria-hidden="true" className="grid gap-3">
      <Skeleton className="h-6 w-40" />
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className="h-16.5 w-full" />
      ))}
    </div>
  )
}
