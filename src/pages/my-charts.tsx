import { ArrowUpDownIcon, PlusIcon } from "lucide-react"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import {
  copyChart,
  deleteChart,
  refreshMyCharts,
  reorderCharts,
  useMyCharts,
} from "@/api/my-charts"
import { AddCard } from "@/components/add-card"
import { ChartCard } from "@/components/chart-card"
import { ChartForm } from "@/components/chart-form"
import { ChartMenu, moreId, setUpId } from "@/components/chart-menu"
import { DeleteQuestion } from "@/components/delete-question"
import { CalendarIcon } from "@/components/icons"
import { LeaveQuestion } from "@/components/leave-question"
import { LoadError } from "@/components/load-error"
import { MyExercises } from "@/components/my-exercises"
import { Reorder } from "@/components/reorder"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Segment, Segments } from "@/components/ui/segments"
import { QuietSelect } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { showErrorToast, showToast } from "@/components/ui/toast"
import {
  chartName,
  PERIODS,
  settingsOf,
  withNames,
  type Chart,
  type Period,
} from "@/lib/chart"
import { errorKey } from "@/lib/errors"
import {
  ADD_LINK,
  chartLink,
  EXERCISES_LINK,
  isUpToDate,
  REORDER_LINK,
  useNothingOpened,
  useOpened,
  useOpenedForm,
  useOpenOnPage,
} from "@/lib/opened"
import { copyName } from "@/lib/text"
import { useChartCount, useChartPeriod } from "@/lib/use-chart-display"
import { useLatest } from "@/lib/use-latest"
import { cn } from "@/lib/utils"
import { MyProgress } from "@/pages/my-progress"

/** The charts that the member made from their validated workouts. */
export function MyChartsPage() {
  const { t } = useTranslation()
  const [period] = useChartPeriod()
  const charts = useMyCharts(period)

  return (
    <MyProgress
      action={
        <Link {...ADD_LINK} id={ADD_ID} className={buttonVariants()}>
          <PlusIcon />
          {t("chart.add")}
        </Link>
      }
      tools={
        charts.data && charts.data.length > 0 && <Tools charts={charts.data} />
      }
    >
      {charts.error && (
        <LoadError
          error={charts.error}
          onRetry={() => void charts.refetch()}
          className="mb-5"
        />
      )}
      {charts.data ? (
        <>
          <Charts charts={charts.data} period={period} />
          <Opened
            charts={charts.data}
            period={period}
            isUpToDate={isUpToDate(charts)}
          />
        </>
      ) : (
        !charts.error && <Grid>{[0, 1, 2, 3].map(skeleton)}</Grid>
      )}
    </MyProgress>
  )
}

const ADD_ID = "add-chart"

const skeleton = (index: number) => <Skeleton key={index} className="h-72" />

/** On the right of the tabs: the order, the period, and how many are on the screen. */
function Tools({ charts }: { charts: Chart[] }) {
  const { t } = useTranslation()
  const [period, setPeriod] = useChartPeriod()
  const { count, counts, setCount } = useChartCount()

  return (
    <div className="flex shrink-0 items-center max-md:flex-wrap max-md:justify-between md:gap-1.5 md:pb-1.5">
      {charts.length > 1 && (
        <Link
          {...REORDER_LINK}
          className={cn(
            buttonVariants({ variant: "link", size: "sm" }),
            "max-md:order-2 [&_svg]:size-3.75"
          )}
        >
          <ArrowUpDownIcon />
          {t("day.reorder")}
        </Link>
      )}
      <QuietSelect
        icon={CalendarIcon}
        place="max-md:-ml-2.25"
        aria-label={t("progress.period")}
        value={period}
        onValueChange={(value) => setPeriod(value as Period)}
      >
        {PERIODS.map((period) => (
          <option key={period} value={period}>
            {t(`chart.${period}`)}
          </option>
        ))}
      </QuietSelect>
      <div className="flex items-center gap-2.5 text-sm text-muted-foreground md:ml-2">
        <span aria-hidden="true" className="max-md:hidden">
          {t("progress.onScreen")}
        </span>
        <Segments
          aria-label={t("progress.howMany")}
          value={`${count}`}
          onValueChange={(value) =>
            setCount(counts.find((count) => `${count}` === value)!)
          }
          className="flex-nowrap"
        >
          {counts.map((count) => (
            <Segment
              key={count}
              value={`${count}`}
              className="min-h-8.5 min-w-9 px-2 tabular-nums"
            >
              {count}
            </Segment>
          ))}
        </Segments>
      </div>
    </div>
  )
}

function Grid({ children }: { children: React.ReactNode }) {
  const { count } = useChartCount()

  return (
    <div
      className={cn(
        "grid gap-3 *:min-w-0 md:gap-3.5",
        count === 6 ? "md:grid-cols-3" : count !== 1 && "md:grid-cols-2"
      )}
    >
      {children}
    </div>
  )
}

function Charts({ charts, period }: { charts: Chart[]; period: Period }) {
  const { t, i18n } = useTranslation()
  const { count } = useChartCount()
  const open = useOpenOnPage()
  const [deleting, setDeleting] = useState<Chart>()
  const shown = useLatest(deleting)
  const nameOf = (chart: Chart) => chartName(chart, chart.data.form, i18n)
  const columns = count === 6 ? 3 : count === 1 ? 1 : 2

  async function copy(chart: Chart) {
    const name = copyName(nameOf(chart), t, "chart.copyName")
    try {
      const { id } = await copyChart(chart.id, { ...settingsOf(chart), name })
      await refreshMyCharts()
      showToast(t("chart.duplicated"), {
        label: t("chart.setUp"),
        onClick: () => open(chartLink(id), "/me/progress"),
      })
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      await refreshMyCharts()
    }
  }

  if (charts.length === 0) return <FirstChart />
  return (
    <>
      <Grid>
        {withNames(charts, i18n).map((chart) => (
          <MyChart
            key={chart.id}
            chart={chart}
            name={nameOf(chart)}
            period={period}
            onCopy={() => void copy(chart)}
            onDelete={() => setDeleting(chart)}
          />
        ))}
        {/* On a phone, there is one column: no line has a hole. */}
        {charts.length % columns !== 0 && (
          <div className="max-md:hidden">
            <AddCard className="min-h-30">{t("chart.add")}</AddCard>
          </div>
        )}
      </Grid>
      <DeleteQuestion
        isOpen={deleting !== undefined}
        onClose={() => setDeleting(undefined)}
        title={t("chart.deleteTitle", { name: shown ? nameOf(shown) : "" })}
        text={t("chart.deleteText")}
        onConfirm={async () => {
          await deleteChart(deleting!.id)
          await refreshMyCharts()
          showToast(t("chart.deleted"))
          setDeleting(undefined)
        }}
        onOutdated={refreshMyCharts}
        // Its menu goes away with it.
        finalFocus={() =>
          document.getElementById(moreId(shown!.id)) ??
          document.getElementById(ADD_ID)
        }
      />
    </>
  )
}

type MyChartProps = {
  chart: Chart
  name: string
  period: Period
  onCopy: () => void
  onDelete: () => void
}

function MyChart({ chart, name, period, onCopy, onDelete }: MyChartProps) {
  const { count } = useChartCount()
  const open = useOpenOnPage()
  const [isTable, setIsTable] = useState(false)

  return (
    <ChartCard
      chart={chart}
      data={chart.data}
      period={period}
      size={count}
      isTable={isTable}
      onPickMuscles={() => open(EXERCISES_LINK, "/me/progress")}
      tools={
        <ChartMenu
          id={chart.id}
          name={name}
          isTable={isTable}
          onTable={setIsTable}
          onCopy={onCopy}
          onDelete={onDelete}
        />
      }
    />
  )
}

function FirstChart() {
  const { t } = useTranslation()

  return (
    <Card className="grid justify-items-start gap-5">
      <div>
        <h2 className="text-xl font-strong">{t("chart.addFirstTitle")}</h2>
        <p className="mt-1.5 max-w-[56ch] text-muted-foreground">
          {t("chart.addFirstText")}
        </p>
      </div>
      <Link {...ADD_LINK} className={buttonVariants()}>
        <PlusIcon />
        {t("chart.add")}
      </Link>
    </Card>
  )
}

/** What the address opens above the page: the form of a chart, their order, or my exercises. */
function Opened({
  charts,
  period,
  isUpToDate,
}: {
  charts: Chart[]
  period: Period
  isUpToDate: boolean
}) {
  const { t, i18n } = useTranslation()
  const { parameters, close, goBack, closeSaved, setHasChanges, question } =
    useOpened()
  const form = useOpenedForm(parameters, charts, { names: ["add", "chart"] })
  const canReorder = charts.length > 1
  const isMissing = parameters.has("reorder") && !canReorder
  useNothingOpened(isUpToDate && (isMissing || form.isMissing), closeSaved)
  const saved = useRef("")

  return (
    <>
      <Dialog
        open={form.isOpen}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent
          isFull
          className="md:max-w-280 md:has-data-[slot=chart-templates]:max-w-180"
          // What opened the form of a new one may be gone: the first one takes the place of its card.
          finalFocus={() =>
            document.getElementById(setUpId(saved.current)) ?? true
          }
        >
          <ChartForm
            key={form.key}
            chart={form.item}
            period={period}
            onChange={setHasChanges}
            onClose={goBack}
            onSaved={(id) => {
              saved.current = id
              closeSaved()
            }}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <Dialog
        open={parameters.has("reorder") && canReorder}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent className="md:max-w-120">
          <Reorder
            title={t("chart.reorderTitle")}
            hint={t("chart.reorderHint")}
            done={t("chart.reordered")}
            items={withNames(charts, i18n).map((chart) => ({
              id: chart.id,
              name: chartName(chart, chart.data.form, i18n),
            }))}
            save={reorderCharts}
            refresh={refreshMyCharts}
            onChange={setHasChanges}
            onClose={goBack}
            onSaved={closeSaved}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <MyExercises
        isOpen={parameters.has("exercises")}
        onClose={close}
        onChange={setHasChanges}
      >
        <LeaveQuestion question={question} />
      </MyExercises>
    </>
  )
}
