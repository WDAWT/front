import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { DietDay } from "@/api/members"
import { SupplementAmounts } from "@/components/supplement-amounts"
import { TaskGlyph } from "@/components/task-glyph"
import { Badge } from "@/components/ui/badge"
import { WorkoutMini } from "@/components/workout-mini"
import { holdsMeals, nextSlot, slotsOf, type DaySlot } from "@/lib/diet-day"
import { mealText } from "@/lib/meal"
import { energyIfAny } from "@/lib/nutrition"
import { editLink, mealLink, onPage, workoutLink } from "@/lib/opened"
import { capsOf, taskLine, taskName, type Task } from "@/lib/task"
import { clockOf, timeText } from "@/lib/times"
import { cn } from "@/lib/utils"
import { exercisesText, taskCount } from "@/lib/workout"

/** What one of your days holds, on the home page. */
export function DaySlots({ day, now }: { day: DietDay; now: Date }) {
  const { t } = useTranslation()
  const slots = slotsOf(day)
  const next = nextSlot(slots, clockOf(now))

  if (slots.length === 0) {
    return <p className="mt-3 text-muted-foreground">{t("day.noMeals")}</p>
  }
  return (
    <>
      <ul className="mt-3">
        {slots.map((slot) => (
          <li
            key={`${slot.time} ${slot.meal?.id ?? "workout"}`}
            className="border-t last:*:pb-0"
          >
            <Slot dayId={day.id} slot={slot} isNext={slot === next} />
          </li>
        ))}
      </ul>
      {!holdsMeals(day.kind) && day.workout?.workout && (
        <Tasks tasks={day.workout.workout.tasks} />
      )}
    </>
  )
}

type SlotProps = { dayId: string; slot: DaySlot; isNext: boolean }

function Slot({ dayId, slot: { time, meal, workout }, isNext }: SlotProps) {
  const { t, i18n } = useTranslation()
  const what = meal
    ? {
        link: onPage(mealLink(meal.id), "/me/meals", "/"),
        name: meal.name,
        text: mealText(meal, i18n),
      }
    : workout
      ? {
          link: onPage(workoutLink(workout.id), "/me/workouts", "/"),
          name: workout.name,
          text: exercisesText(workout),
        }
      : {
          link: onPage(editLink(dayId), "/me/days", "/"),
          name: t("day.workoutGone"),
          text: t("day.workoutGoneText"),
        }

  return (
    <Link
      {...what.link}
      className={cn(
        "group grid gap-x-3 gap-y-2.5 py-3.5 md:gap-x-4.5 md:gap-y-0",
        i18n.language === "en"
          ? "grid-cols-[70px_minmax(0,1fr)_auto] md:grid-cols-[70px_minmax(0,5fr)_minmax(0,4fr)_72px]"
          : "grid-cols-[44px_minmax(0,1fr)_auto] md:grid-cols-[44px_minmax(0,5fr)_minmax(0,4fr)_72px]"
      )}
    >
      <span className="font-strong tabular-nums">
        {timeText(time, i18n.language)}
      </span>
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-2.25">
          <span className="font-strong wrap-anywhere underline-offset-3 group-hover:underline">
            {what.name}
          </span>
          {isNext && <Badge>{t("home.next")}</Badge>}
        </span>
        <span className="block text-sm leading-[1.45] wrap-anywhere text-muted-foreground">
          {what.text}
        </span>
      </span>
      {(workout || (meal && meal.supplements.length > 0)) && (
        <span className="col-span-2 col-start-2 row-start-2 md:col-span-1 md:col-start-3 md:row-start-1">
          {meal ? (
            <SupplementAmounts supplements={meal.supplements} />
          ) : (
            <span className="flex min-w-0 items-center gap-2.5 text-sm leading-[1.4]">
              <WorkoutMini />
              <span>
                <span className="block font-semibold">{t("day.training")}</span>
                <span className="block text-muted-foreground">
                  {workout && taskCount(workout.tasks, i18n)}
                </span>
              </span>
            </span>
          )}
        </span>
      )}
      <span className="col-start-3 row-start-1 text-right whitespace-nowrap text-muted-foreground tabular-nums md:col-start-4">
        {meal && energyIfAny(meal.totals, i18n)}
      </span>
    </Link>
  )
}

/** Those of a day that only holds a workout. */
function Tasks({ tasks }: { tasks: Task[] }) {
  const { t, i18n } = useTranslation()

  return (
    <ol
      className={cn(
        "mt-3.5 border-t",
        // Under the names.
        i18n.language === "en" ? "md:ml-22" : "md:ml-15.5"
      )}
    >
      {tasks.map((task, index) => (
        <li
          key={index}
          className="flex items-center gap-3.5 border-t py-2.75 first:border-t-0 last:pb-0"
        >
          <TaskGlyph caps={capsOf(task)} className="w-11.5 md:w-15.5" />
          <span className="min-w-0 flex-1">
            <span className="block font-semibold wrap-anywhere">
              {taskName(task)}
            </span>
            <span className="text-sm leading-[1.45] text-muted-foreground">
              {taskLine(task, i18n)}
            </span>
          </span>
          <Badge className="max-md:hidden">{t(`task.${task.method}`)}</Badge>
        </li>
      ))}
    </ol>
  )
}
