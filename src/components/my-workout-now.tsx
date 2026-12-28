import type { i18n as I18n } from "i18next"
import { CheckIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { Workout } from "@/api/members"
import { useLastLog } from "@/api/my-workout-logs"
import { LoadError } from "@/components/load-error"
import { TaskStrip } from "@/components/task-glyph"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardTitle } from "@/components/ui/card"
import { longDate } from "@/lib/dates"
import { capsOfDone, type WorkoutLog } from "@/lib/log"
import { logLink, onPage, validateLink } from "@/lib/opened"
import { capsOf } from "@/lib/task"
import { cn } from "@/lib/utils"

type MyWorkoutNowProps = {
  /** That of the day on screen. */
  workout: Workout
  /** The day in Paris. */
  today: string
}

/** The workout of the day: to validate or, once it is done, what was done. */
export function MyWorkoutNow({ workout, today }: MyWorkoutNowProps) {
  const { t, i18n } = useTranslation()
  const { data: last, error, refetch } = useLastLog(workout.id)
  const isDone = last?.done_on === today

  return (
    <Card>
      <div className="-mt-2 -mr-2.5 mb-1 flex items-center justify-between gap-3">
        <CardTitle className="mb-0">{t("home.myWorkout")}</CardTitle>
        <Link
          to="/me/progress"
          className={buttonVariants({ variant: "link", size: "sm" })}
        >
          {t("progress.title")}
        </Link>
      </div>
      {error && !last && (
        <LoadError error={error} onRetry={() => void refetch()} />
      )}
      {isDone ? (
        <Link
          {...onPage(logLink(last.id), "/me/workouts", "/")}
          className="grid gap-3"
        >
          <Name name={last.workout_name}>{doneText(last, i18n)}</Name>
          <TaskStrip
            size="sm"
            tasks={last.tasks.map(({ method, exercises }) =>
              capsOfDone(method, exercises)
            )}
          />
        </Link>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3.5">
            <Name name={workout.name}>
              {last === undefined
                ? ""
                : last === null
                  ? t("home.notDone")
                  : t("home.lastDone", {
                      day: longDate(last.done_on, i18n.language, today),
                    })}
            </Name>
            <TaskStrip
              size="sm"
              tasks={workout.tasks.map(capsOf)}
              className="shrink-0"
            />
          </div>
          <Link
            {...onPage(validateLink(workout.id), "/me/workouts", "/")}
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-3.5 w-full"
            )}
          >
            <CheckIcon />
            {t("workout.validate")}
          </Link>
        </>
      )}
    </Card>
  )
}

function Name({ name, children }: { name: string; children: string }) {
  return (
    <span className="min-w-0">
      <b className="font-strong wrap-anywhere">{name}</b>
      {/* It keeps its place while it loads. */}
      <span className="block min-h-[1lh] text-sm text-muted-foreground">
        {children}
      </span>
    </span>
  )
}

/** « Validée, 26 séries, 5 records » */
function doneText({ set_count, records }: WorkoutLog, { t }: I18n): string {
  const sets = t("task.setCount", { count: set_count })
  return records.length > 0
    ? t("home.doneWithRecords", { sets, count: records.length })
    : t("home.done", { sets })
}
