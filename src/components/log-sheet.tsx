import { ChartLineIcon, PencilIcon, TrophyIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, type LinkProps } from "react-router"

import { NumberCell, NumberHead } from "@/components/nutrition-table"
import { DeleteButton } from "@/components/owner-buttons"
import { TaskStrip } from "@/components/task-glyph"
import {
  bodyClassName,
  nameClassName,
  Reps,
  TaskHead,
} from "@/components/task-list"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { DialogTitle } from "@/components/ui/dialog"
import { Figure } from "@/components/ui/figure"
import {
  Sheet,
  SheetBody,
  SheetFooter,
  SheetHead,
  type SheetBack,
} from "@/components/ui/sheet"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import { dayName } from "@/lib/dates"
import { setText } from "@/lib/exercise"
import {
  capsOfDone,
  doneName,
  doneSetName,
  recordName,
  type WorkoutLog,
} from "@/lib/log"
import { weightText } from "@/lib/task"
import type { SavedLog } from "@/lib/use-opened-log"
import { cn } from "@/lib/utils"

type LogSheetProps = {
  isOpen: boolean
  /** Still there while the sheet closes. */
  log?: WorkoutLog
  /** What has just happened to it. */
  saved?: SavedLog
  /** The day in Paris. */
  today: string
  back?: SheetBack
  editLink?: LinkProps
  /** Asks before it deletes it. */
  onDelete: () => void
  onClose: (reason: string) => void
}

/** A validated workout, to read: its records, then what was done and what was done before. */
export function LogSheet({
  isOpen,
  log,
  saved,
  today,
  back,
  editLink,
  onDelete,
  onClose,
}: LogSheetProps) {
  const { t, i18n } = useTranslation()

  return (
    <Sheet isOpen={isOpen} onClose={onClose} isNarrow>
      {log && (
        <>
          <SheetBody>
            <SheetHead back={back}>
              <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
                {log.workout_name}
                {saved && (
                  <Badge role="status" className="ml-2.5 align-[3px]">
                    {t(
                      saved === "validated" ? "log.validated" : "common.saved"
                    )}
                  </Badge>
                )}
              </DialogTitle>
              <p className="mt-1.5 text-muted-foreground">
                {dayName(log.done_on, i18n.language, today)}
              </p>
            </SheetHead>
            <Band log={log} />
            {log.records.length > 0 && <Records records={log.records} />}
            <DoneTasks tasks={log.tasks} />
          </SheetBody>
          <SheetFooter>
            {saved !== "validated" && <DeleteButton onClick={onDelete} />}
            {editLink && (
              <Link
                {...editLink}
                className={buttonVariants({ variant: "outline" })}
              >
                <PencilIcon />
                {t("common.edit")}
              </Link>
            )}
            {saved === "validated" && (
              <Link to="/me/progress" className={buttonVariants()}>
                <ChartLineIcon />
                {t("log.seeProgress")}
              </Link>
            )}
          </SheetFooter>
        </>
      )}
    </Sheet>
  )
}

function Band({ log }: { log: WorkoutLog }) {
  const { t } = useTranslation()

  return (
    <div className="grid items-center gap-3 rounded-tile bg-muted p-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-8 md:gap-y-1 md:px-5 md:py-4.5">
      <p className="flex items-baseline gap-2 md:block">
        <Figure>{t("task.setCount", { count: log.set_count })}</Figure>
        {log.improved_exercises > 0 && (
          <span className="text-sm text-muted-foreground">
            {t("log.improved", { count: log.improved_exercises })}
          </span>
        )}
      </p>
      <TaskStrip
        tasks={log.tasks.map(({ method, exercises }) =>
          capsOfDone(method, exercises)
        )}
        className="md:justify-end"
      />
      {log.muscles.length > 0 && (
        <ul
          aria-label={t("log.muscles")}
          className="col-span-full mt-0.5 flex flex-wrap gap-x-4.5 gap-y-1.5 border-t pt-3"
        >
          {log.muscles.map(({ muscle, sets }) => (
            <li key={muscle}>
              <b className="mr-1.5 font-strong tabular-nums">{sets}</b>
              {t(`muscle.${muscle}`)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const MOST_RECORDS = 3

function Records({ records }: Pick<WorkoutLog, "records">) {
  const { t, i18n } = useTranslation()
  const others = records.length - MOST_RECORDS

  return (
    <section className="flex items-start gap-3 rounded-card bg-accent py-3.5 pr-4.5 pl-4 text-accent-foreground">
      <TrophyIcon className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <h3 className="font-strong">
          {t("log.recordsThatDay", { count: records.length })}
        </h3>
        {records.slice(0, MOST_RECORDS).map((record, index) => (
          <RecordLine key={index}>
            <span>{recordName(record, i18n)}</span>
            <b className="font-strong whitespace-nowrap tabular-nums">
              {setText(record, i18n)}
            </b>
          </RecordLine>
        ))}
        {others > 0 && (
          <RecordLine>{t("log.moreRecords", { count: others })}</RecordLine>
        )}
      </div>
    </section>
  )
}

function RecordLine({ children }: { children: ReactNode }) {
  return (
    <p className="mt-0.5 flex justify-between gap-x-3 max-md:flex-wrap md:gap-x-3.5">
      {children}
    </p>
  )
}

function DoneTasks({ tasks }: Pick<WorkoutLog, "tasks">) {
  return (
    <ol className="grid gap-7">
      {tasks.map(({ method, exercises }, index) => (
        <li key={index} className="min-w-0">
          <TaskHead
            rank={index + 1}
            method={method}
            caps={capsOfDone(method, exercises)}
            className="mb-2"
          >
            {doneName(exercises)}
          </TaskHead>
          {exercises.map((exercise, k) => (
            <DoneSets
              key={k}
              method={method}
              exercise={exercise}
              // Alone, it already gives its name to the task.
              isNamed={exercises.length > 1}
            />
          ))}
        </li>
      ))}
    </ol>
  )
}

type DoneTask = WorkoutLog["tasks"][number]
type DoneSetsProps = {
  method: DoneTask["method"]
  exercise: DoneTask["exercises"][number]
  isNamed: boolean
}

/** Each set, with what was done at its place the last time. */
function DoneSets({ method, exercise, isNamed }: DoneSetsProps) {
  const { t, i18n } = useTranslation()
  const { name, sets, previous } = exercise

  return (
    <Table className="table-fixed [&+&]:mt-4.5">
      <thead>
        <tr>
          <TableHead>
            {isNamed ? (
              <b className="text-base font-semibold wrap-anywhere text-foreground">
                {name}
              </b>
            ) : (
              t("task.set")
            )}
          </TableHead>
          <NumberHead className="w-1/5 md:w-[21%]">
            {t("task.weight")}
          </NumberHead>
          <NumberHead className="w-[14%] md:w-[21%]">
            <Reps />
          </NumberHead>
          <NumberHead className="w-[32%] md:w-[21%]">
            {t("log.before")}
          </NumberHead>
        </tr>
      </thead>
      <TableBody className={bodyClassName}>
        {sets.map((set, index) => {
          const before = previous?.sets[index]
          const isTop = method === "top_set" && index === 0
          return (
            <tr key={index} className={cn(isTop && "*:font-strong!")}>
              <th scope="row" className={nameClassName}>
                {doneSetName(method, index, i18n, isNamed)}
                {set.is_record && (
                  <span
                    title={t("log.record")}
                    className="ml-2 inline-block align-[-3px] text-accent-foreground"
                  >
                    <TrophyIcon className="inline size-4 align-baseline" />
                    <span className="sr-only">{t("log.record")}</span>
                  </span>
                )}
              </th>
              <NumberCell className="max-[360px]:whitespace-normal">
                {weightText(set.weight_kg, i18n)}
              </NumberCell>
              <NumberCell>{set.reps}</NumberCell>
              <NumberCell className="whitespace-nowrap text-muted-foreground max-md:text-sm">
                {before ? setText(before, i18n) : "–"}
              </NumberCell>
            </tr>
          )
        })}
      </TableBody>
    </Table>
  )
}
