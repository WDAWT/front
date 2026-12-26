import { useTranslation } from "react-i18next"

import { NumberCell, NumberHead } from "@/components/nutrition-table"
import { TaskGlyph } from "@/components/task-glyph"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import {
  capsOf,
  isGroup,
  restText,
  setRows,
  taskHead,
  weightText,
  type Task,
} from "@/lib/task"
import { cn } from "@/lib/utils"

/** The tasks of a workout, to read: each one with its sets, or with its exercises. */
export function TaskList({ tasks }: { tasks: Task[] }) {
  const { t, i18n } = useTranslation()

  return (
    <ol className="grid gap-7">
      {tasks.map((task, index) => (
        <li key={index} className="min-w-0">
          <div className="mb-2 flex items-center gap-x-2.5 gap-y-1.5 max-md:flex-wrap md:gap-x-3">
            <span className="min-w-3 shrink-0 font-strong text-muted-foreground tabular-nums">
              {index + 1}
            </span>
            <h3 className="min-w-0 flex-1 text-heading font-strong wrap-anywhere max-md:basis-[calc(100%-30px)]">
              {taskHead(task, i18n)}
            </h3>
            <TaskGlyph
              caps={capsOf(task)}
              className="max-md:ml-5.5 max-md:h-5.5"
            />
            <Badge>{t(`task.${task.method}`)}</Badge>
          </div>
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
            <NumberCell>{set.reps}</NumberCell>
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
            <NumberCell>{set.reps}</NumberCell>
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}

function Reps() {
  const { t } = useTranslation()

  return (
    <>
      <span className="md:hidden">{t("task.repsShort")}</span>
      <span className="max-md:hidden">{t("task.reps")}</span>
    </>
  )
}

const bodyClassName = "[&_td,&_th]:h-10.5"
const nameClassName = "py-2 pr-2.5 leading-[1.4] wrap-anywhere"
