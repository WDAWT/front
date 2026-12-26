import { useTranslation } from "react-i18next"

import { WorkoutStrip } from "@/components/task-glyph"
import type { Task } from "@/lib/task"
import { exerciseCount, taskCount } from "@/lib/workout"

/** At the bottom of a form, instead of the energy. */
export function WorkoutTotal({ tasks }: { tasks: Task[] }) {
  const { i18n } = useTranslation()

  return (
    <div
      aria-live="polite"
      className="grid shrink-0 grid-cols-[auto_1fr] items-baseline gap-x-2.5 gap-y-1.5 border-t bg-muted px-4.5 py-3 md:grid-cols-[auto_auto_minmax(0,1fr)] md:items-center md:gap-x-7 md:px-7 md:py-3.5"
    >
      <b className="text-xl leading-[1.3] font-bold tracking-[-0.015em] whitespace-nowrap tabular-nums">
        {taskCount(tasks, i18n)}
      </b>
      <span className="text-muted-foreground">
        {exerciseCount(tasks, i18n)}
      </span>
      <WorkoutStrip
        tasks={tasks}
        className="max-md:col-span-full md:justify-end"
      />
    </div>
  )
}
