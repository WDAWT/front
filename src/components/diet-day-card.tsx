import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, type LinkProps } from "react-router"

import type { DietDay } from "@/api/members"
import { DayKindBadge } from "@/components/day-kind"
import {
  dietCardClassName,
  DietCardHead,
  DietCardRows,
  DietCardSupplements,
  DietCardTotals,
} from "@/components/diet-card"
import { HoursRack } from "@/components/hours-rack"
import { WorkoutStrip } from "@/components/task-glyph"
import { daySummary, holdsMeals, slotsOf, supplementsOf } from "@/lib/diet-day"
import { energyFigure, energyIfAny, hasEnergy } from "@/lib/nutrition"
import { dayLink } from "@/lib/opened"
import { cn } from "@/lib/utils"
import { taskCount, taskRows } from "@/lib/workout"

const MOST_ROWS = 6

type DietDayCardProps = {
  day: DietDay
  /** Where it leads, when it is not above this page. */
  link?: LinkProps
  /** Above its name: whose day it is. */
  owner?: ReactNode
  rackClassName?: string
}

export function DietDayCard({
  day,
  link = dayLink(day.id),
  owner,
  rackClassName,
}: DietDayCardProps) {
  const { t, i18n } = useTranslation()
  const { kind, meals, totals } = day
  const supplements = supplementsOf(meals)
  // Without any meal, what the workout is made of takes the place of the energy.
  const onlyTasks = holdsMeals(kind) ? undefined : day.workout?.workout?.tasks

  const slots = slotsOf(day)
  const rows = slots.slice(0, MOST_ROWS).map((slot) => {
    const { time, meal, workout } = slot
    if (!meal) {
      return {
        time,
        name: workout?.name ?? t("day.workoutGone"),
        figure: workout ? taskCount(workout.tasks, i18n) : undefined,
      }
    }
    return {
      time,
      name: meal.name,
      figure: hasEnergy(meal.totals)
        ? energyFigure(meal.totals.energy_kcal, i18n)
        : undefined,
    }
  })
  const tasks = onlyTasks && taskRows(onlyTasks, i18n)

  return (
    <Link {...link} className={cn(dietCardClassName, "hover:border-pill-soft")}>
      {owner}
      <DietCardHead
        name={day.name}
        figure={
          onlyTasks ? taskCount(onlyTasks, i18n) : energyIfAny(totals, i18n)
        }
        text={
          <>
            <DayKindBadge kind={kind} />
            {daySummary(day, i18n)}
          </>
        }
      />
      <HoursRack
        times={meals.map(({ time }) => time)}
        workoutTime={day.workout?.time}
        className={rackClassName}
      />
      {rows.length > 0 && (
        <DietCardRows
          hasTimes
          rows={[...rows, ...(tasks?.rows ?? [])]}
          others={tasks?.others ?? slots.length - rows.length}
        />
      )}
      {onlyTasks ? (
        <WorkoutStrip tasks={onlyTasks} className="mt-auto" />
      ) : (
        <DietCardTotals totals={totals} className="mt-auto" />
      )}
      {supplements.length > 0 && (
        <DietCardSupplements
          supplements={supplements}
          isNameHidden
          className={cn(!hasEnergy(totals) && "mt-auto")}
        />
      )}
    </Link>
  )
}
