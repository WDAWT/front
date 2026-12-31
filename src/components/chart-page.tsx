import { ArrowUpDownIcon, PlusIcon } from "lucide-react"
import { useRef, useState, type ComponentType, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { AddCard } from "@/components/add-card"
import { ChartMenu, moreId, setUpId } from "@/components/chart-menu"
import { DeleteQuestion } from "@/components/delete-question"
import { CalendarIcon } from "@/components/icons"
import { LeaveQuestion } from "@/components/leave-question"
import { Reorder } from "@/components/reorder"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Segment, Segments } from "@/components/ui/segments"
import { QuietSelect } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { PERIODS, type Period } from "@/lib/chart"
import type { ChartSize } from "@/lib/chart-drawing"
import { errorKey } from "@/lib/errors"
import {
  ADD_LINK,
  chartLink,
  REORDER_LINK,
  useNothingOpened,
  useOpened,
  useOpenedForm,
  useOpenOnPage,
  type OpeningPage,
} from "@/lib/opened"
import { copyName } from "@/lib/text"
import {
  useChartCount,
  useChartPeriod,
  type ChartArea,
} from "@/lib/use-chart-display"
import { useLatest } from "@/lib/use-latest"
import { cn } from "@/lib/utils"

// A page of charts, whatever they are about: what is around them, and what their owner does with them.

const ADD_ID = "add-chart"

/** On the right of the title. */
export function AddChart() {
  const { t } = useTranslation()

  return (
    <Link {...ADD_LINK} id={ADD_ID} className={buttonVariants()}>
      <PlusIcon />
      {t("chart.add")}
    </Link>
  )
}

/** Above the charts: their order, their period, and how many are on the screen. */
export function ChartTools({
  area,
  total,
}: {
  area: ChartArea
  total: number
}) {
  const { t } = useTranslation()
  const [period, setPeriod] = useChartPeriod(area)
  const { count, counts, setCount } = useChartCount(area)

  return (
    <div className="flex shrink-0 items-center max-md:flex-wrap max-md:justify-between md:gap-1.5 md:pb-1.5">
      {total > 1 && (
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

type GridProps = { area: ChartArea; children: ReactNode }

function Grid({ area, children }: GridProps) {
  const { count } = useChartCount(area)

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

export const ChartSkeletons = ({ area }: { area: ChartArea }) => (
  <Grid area={area}>
    {[0, 1, 2, 3].map((index) => (
      <Skeleton key={index} className="h-72" />
    ))}
  </Grid>
)

type ChartsProps<Chart> = {
  area: ChartArea
  page: OpeningPage
  charts: Chart[]
  nameOf: (chart: Chart) => string
  /** One of them, as large as so many on the screen, with its menu. */
  draw: (
    chart: Chart,
    how: { size: ChartSize; isTable: boolean; tools: ReactNode }
  ) => ReactNode
  /** Saves the same one under another name, just after it. */
  copy: (chart: Chart, name: string) => Promise<{ id: string }>
  remove: (id: string) => Promise<unknown>
  /** What stays when one of them is deleted. */
  deleteText: string
  /** Gives the page what changed. Never fails. */
  refresh: () => Promise<void>
}

export function Charts<Chart extends { id: string }>({
  area,
  page,
  charts,
  nameOf,
  draw,
  copy,
  remove,
  deleteText,
  refresh,
}: ChartsProps<Chart>) {
  const { t } = useTranslation()
  const { count } = useChartCount(area)
  const open = useOpenOnPage()
  const [deleting, setDeleting] = useState<Chart>()
  const shown = useLatest(deleting)
  const columns = count === 6 ? 3 : count === 1 ? 1 : 2

  async function duplicate(chart: Chart) {
    try {
      const { id } = await copy(
        chart,
        copyName(nameOf(chart), t, "chart.copyName")
      )
      await refresh()
      showToast(t("chart.duplicated"), {
        label: t("chart.setUp"),
        onClick: () => open(chartLink(id), page),
      })
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      await refresh()
    }
  }

  return (
    <>
      <Grid area={area}>
        {charts.map((chart) => (
          <OneChart
            key={chart.id}
            id={chart.id}
            name={nameOf(chart)}
            draw={(isTable, tools) =>
              draw(chart, { size: count, isTable, tools })
            }
            onCopy={() => void duplicate(chart)}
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
        text={deleteText}
        onConfirm={async () => {
          await remove(deleting!.id)
          await refresh()
          showToast(t("chart.deleted"))
          setDeleting(undefined)
        }}
        onOutdated={refresh}
        // Its menu goes away with it.
        finalFocus={() =>
          document.getElementById(moreId(shown!.id)) ??
          document.getElementById(ADD_ID)
        }
      />
    </>
  )
}

type OneChartProps = {
  id: string
  name: string
  draw: (isTable: boolean, tools: ReactNode) => ReactNode
  onCopy: () => void
  onDelete: () => void
}

function OneChart({ draw, ...menu }: OneChartProps) {
  const [isTable, setIsTable] = useState(false)
  return draw(
    isTable,
    <ChartMenu isTable={isTable} onTable={setIsTable} {...menu} />
  )
}

/** In the place of the charts, before the first one. */
export function FirstChart({ text }: { text: string }) {
  const { t } = useTranslation()

  return (
    <Card className="grid justify-items-start gap-5">
      <div>
        <h2 className="text-xl font-strong">{t("chart.addFirstTitle")}</h2>
        <p className="mt-1.5 max-w-[56ch] text-muted-foreground">{text}</p>
      </div>
      <Link {...ADD_LINK} className={buttonVariants()}>
        <PlusIcon />
        {t("chart.add")}
      </Link>
    </Card>
  )
}

/** Where the curves start, before anything can be drawn. */
export function NothingYet({
  title,
  text,
  children,
}: {
  title: string
  text: string
  /** What leads to the first point. */
  children: ReactNode
}) {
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
        <h2 className="text-xl font-strong">{title}</h2>
        <p className="mt-1.5 max-w-[56ch] text-muted-foreground">{text}</p>
      </div>
      {children}
    </Card>
  )
}

/** The form of a chart, which is inside a dialog. */
export type ChartFormProps<Chart> = {
  /** The one to set up. Without it, a new one starts from a template. */
  chart?: Chart
  /** The one of the page. */
  period: Period
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: (id: string) => void
}

type ChartDialogsProps<Chart> = {
  charts: Chart[]
  /** Everything that the API has is there. */
  isUpToDate: boolean
  nameOf: (chart: Chart) => string
  period: Period
  Form: ComponentType<ChartFormProps<Chart>>
  reorder: (ids: string[]) => Promise<unknown>
  refresh: () => Promise<void>
  /** What else the address can open. */
  children?: (opened: ReturnType<typeof useOpened>) => ReactNode
}

/** What the address opens above the page: the form of a chart, or their order. */
export function ChartDialogs<Chart extends { id: string }>({
  charts,
  isUpToDate,
  nameOf,
  period,
  Form,
  reorder,
  refresh,
  children,
}: ChartDialogsProps<Chart>) {
  const { t } = useTranslation()
  const opened = useOpened()
  const { parameters, close, goBack, closeSaved, setHasChanges, question } =
    opened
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
          <Form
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
            items={charts.map((chart) => ({
              id: chart.id,
              name: nameOf(chart),
            }))}
            save={reorder}
            refresh={refresh}
            onChange={setHasChanges}
            onClose={goBack}
            onSaved={closeSaved}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      {children?.(opened)}
    </>
  )
}
