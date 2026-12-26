import { CalendarDaysIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { DietDay, Workout } from "@/api/members"
import {
  dietCardClassName,
  DietCardHead,
  dietCardRowsClassName,
} from "@/components/diet-card"
import { WorkoutStrip } from "@/components/task-glyph"
import { TaskRows } from "@/components/task-rows"
import { workoutLink } from "@/lib/opened"
import { cn } from "@/lib/utils"
import { exercisesText, taskCount } from "@/lib/workout"

type WorkoutCardProps = {
  workout: Workout
  /** Those that hold it. */
  days: DietDay[]
}

export function WorkoutCard({ workout, days }: WorkoutCardProps) {
  const { i18n } = useTranslation()
  const { id, name, description, tasks } = workout

  return (
    <Link
      {...workoutLink(id)}
      className={cn(dietCardClassName, "hover:border-pill-soft")}
    >
      <DietCardHead
        name={name}
        figure={taskCount(tasks, i18n)}
        text={description ?? exercisesText(workout)}
      />
      <WorkoutStrip tasks={tasks} />
      <ul className={dietCardRowsClassName}>
        <TaskRows tasks={tasks} />
      </ul>
      {days.length > 0 && (
        <p className="mt-auto flex min-h-10.75 items-center gap-2.5 border-t pt-2.5 text-sm text-muted-foreground">
          <CalendarDaysIcon className="size-4 shrink-0" />
          <span className="min-w-0 truncate">
            {days.map(({ name }) => name).join(", ")}
          </span>
        </p>
      )}
    </Link>
  )
}
