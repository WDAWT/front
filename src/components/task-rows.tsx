import { useTranslation } from "react-i18next"

import { taskName, taskShort, type Task } from "@/lib/task"

const MOST_ROWS = 5

/** On a card, under what is already there: the first tasks of a workout. */
export function TaskRows({ tasks }: { tasks: Task[] }) {
  const { t, i18n } = useTranslation()
  const others = tasks.length - MOST_ROWS

  return (
    <>
      {tasks.slice(0, MOST_ROWS).map((task, index) => (
        <li key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2.5">
          <span className="truncate text-foreground">{taskName(task)}</span>
          <span>{taskShort(task, i18n)}</span>
        </li>
      ))}
      {others > 0 && <li>{t("day.more", { count: others })}</li>}
    </>
  )
}
