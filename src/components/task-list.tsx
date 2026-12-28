import { useTranslation } from "react-i18next"

import { NumberCell, NumberHead } from "@/components/nutrition-table"
import { TaskGlyph } from "@/components/task-glyph"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import {
  capsOf,
  isGroup,
  repsText,
  restText,
  setRows,
  taskHead,
  weightText,
  type Cap,
  type Method,
  type Task,
} from "@/lib/task"
import { cn } from "@/lib/utils"

type TaskHeadProps = {
  rank: number
  method: Method
  caps: Cap[]
  className?: string
  children: string
}

/** The title of a task: its place, its name, its capsules and its method. */
export function TaskHead({
  rank,
  method,
  caps,
  className,
  children,
}: TaskHeadProps) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        "flex items-center gap-x-2.5 gap-y-1.5 max-md:flex-wrap md:gap-x-3",
        className
      )}
    >
      <span className="min-w-3 shrink-0 font-strong text-muted-foreground tabular-nums">
        {rank}
      </span>
      <h3 className="min-w-0 flex-1 text-heading font-strong wrap-anywhere max-md:basis-[calc(100%-30px)]">
        {children}
      </h3>
      <TaskGlyph caps={caps} className="max-md:ml-5.5 max-md:h-5.5" />
      <Badge>{t(`task.${method}`)}</Badge>
    </div>
  )
}

/** The tasks of a workout, to read: each one with its sets, or with its exercises. */
export function TaskList({ tasks }: { tasks: Task[] }) {
  const { i18n } = useTranslation()

  return (
    <ol className="grid gap-7">
      {tasks.map((task, index) => (
        <li key={index} className="min-w-0">
          <TaskHead
            rank={index + 1}
            method={task.method}
            caps={capsOf(task)}
            className="mb-2"
          >
            {taskHead(task, i18n)}
          </TaskHead>
          {isGroup(task.method) ? (
            <Exercises task={task} />
          ) : (
            <Sets task={task} />
          )}
        </li>
      ))}
    </ol>
  )
}

/** The same set several times in a row is one line. */
function Sets({ task }: { task: Task }) {
  const { t, i18n } = useTranslation()

  return (
    <Table className="table-fixed">
      <thead>
        <tr>
          <TableHead>{t("task.set")}</TableHead>
          <NumberHead className="w-[21%]">{t("task.weight")}</NumberHead>
          <NumberHead className="w-[21%] max-[360px]:w-[15%]">
            <Reps />
          </NumberHead>
          <NumberHead className="w-[21%] max-[360px]:w-[27%]">
            {t("task.rest")}
          </NumberHead>
        </tr>
      </thead>
      <TableBody className={bodyClassName}>
        {setRows(task, i18n).map(({ name, isTop, set }) => (
          <tr key={name} className={cn(isTop && "*:font-strong!")}>
            <th scope="row" className={nameClassName}>
              {name}
            </th>
            <NumberCell className="max-[360px]:whitespace-normal">
              {weightText(set.weight_kg, i18n)}
            </NumberCell>
            <NumberCell>{repsText(set, i18n)}</NumberCell>
            <NumberCell>
              {set.rest_seconds ? restText(set.rest_seconds, i18n) : "–"}
            </NumberCell>
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}

/** The rest is in the title: it comes after all of them. */
function Exercises({ task }: { task: Task }) {
  const { t, i18n } = useTranslation()

  return (
    <Table className="table-fixed">
      <thead>
        <tr>
          <TableHead>{t("task.exercise")}</TableHead>
          <NumberHead className="w-[24%]">{t("task.weight")}</NumberHead>
          <NumberHead className="w-[24%]">
            <Reps />
          </NumberHead>
        </tr>
      </thead>
      <TableBody className={bodyClassName}>
        {task.exercises.map(({ name, sets: [set] }, index) => (
          <tr key={index}>
            <th scope="row" className={nameClassName}>
              {name}
            </th>
            <NumberCell className="max-[360px]:whitespace-normal">
              {weightText(set.weight_kg, i18n)}
            </NumberCell>
            <NumberCell>{repsText(set, i18n)}</NumberCell>
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}

/** The head of their column. */
export function Reps() {
  const { t } = useTranslation()

  return (
    <>
      <span className="md:hidden">{t("task.repsShort")}</span>
      <span className="max-md:hidden">{t("task.reps")}</span>
    </>
  )
}

export const bodyClassName = "[&_td,&_th]:h-10.5"
export const nameClassName = "py-2 pr-2.5 leading-[1.4] wrap-anywhere"
