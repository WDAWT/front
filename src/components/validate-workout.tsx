import { CheckIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import type { Workout } from "@/api/members"
import { buttonVariants } from "@/components/ui/button"
import { longDate } from "@/lib/dates"
import type { WorkoutLog } from "@/lib/log"
import { logOfWorkoutLink, onPage, validateLink } from "@/lib/opened"
import { cn } from "@/lib/utils"

type ValidateWorkoutProps = {
  workout: Workout
  /** The last time it was done, or `null`. Nothing while it loads. */
  last?: WorkoutLog | null
  /** The day in Paris. */
  today: string
}

/** In the sheet of a workout of yours: to say that it is done, and when it last was. */
export function ValidateWorkout({
  workout,
  last,
  today,
}: ValidateWorkoutProps) {
  const { t, i18n } = useTranslation()
  // From one of its days, it opens where the workouts are.
  const { pathname } = useLocation()
  const isDoneToday = last?.done_on === today

  return (
    <>
      <Link
        {...onPage(validateLink(workout.id), "/me/workouts", pathname)}
        className={cn(buttonVariants(), "col-span-full mt-2.5")}
      >
        <CheckIcon />
        {t(isDoneToday ? "workout.validateAgain" : "workout.validate")}
      </Link>
      <p className="col-span-full -mb-2 flex min-h-8 flex-wrap items-center gap-x-0.5 text-sm text-muted-foreground">
        {last === null && t("workout.neverDone")}
        {last && (
          <>
            {isDoneToday
              ? t("workout.doneToday")
              : t("workout.lastDone", {
                  day: longDate(last.done_on, i18n.language, today),
                })}
            <Link
              {...onPage(
                logOfWorkoutLink(workout.id, last.id),
                "/me/workouts",
                pathname
              )}
              className={cn(
                buttonVariants({ variant: "link", size: "sm" }),
                "min-h-8 text-sm"
              )}
            >
              {t("common.view")}
            </Link>
          </>
        )}
      </p>
    </>
  )
}
