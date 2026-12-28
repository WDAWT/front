import type { ReactNode } from "react"

import type { DietDay, Meal, Workout } from "@/api/members"
import { MealSheet } from "@/components/meal-sheet"
import { WorkoutSheet } from "@/components/workout-sheet"
import { daysWithWorkout, mealOfDay, workoutOfDay } from "@/lib/diet-day"
import { useLatest } from "@/lib/use-latest"

type DayContentSheetsProps = {
  /** The one whose sheet is open, if any. */
  day?: DietDay
  /** All those of its owner. */
  days: DietDay[]
  /** The ones of the page. */
  parameters: URLSearchParams
  /** To the day under it. */
  onBack: () => void
  onClose: (reason: string) => void
  /** At their bottom, for the owner of the day. */
  mealButtons?: (meal: Meal) => ReactNode
  workoutButtons?: (workout: Workout) => ReactNode
  /** With the figures of the workout: what its owner did of it. */
  progress?: (workout: Workout) => ReactNode
}

/** Above the sheet of a day: one of its meals, or its workout. */
export function DayContentSheets({
  day,
  days,
  parameters,
  onBack,
  onClose,
  mealButtons,
  workoutButtons,
  progress,
}: DayContentSheetsProps) {
  const meal = mealOfDay(day, parameters.get("meal"))
  const shownMeal = useLatest(meal)
  const workout = workoutOfDay(day, parameters.get("workout"))
  const shownWorkout = useLatest(workout)
  const back = day && { to: day.name, onClick: onBack }

  return (
    <>
      <MealSheet
        isOpen={meal !== undefined}
        meal={shownMeal}
        back={back}
        onClose={onClose}
        buttons={shownMeal && mealButtons?.(shownMeal)}
      />
      <WorkoutSheet
        isOpen={workout !== undefined}
        workout={shownWorkout}
        back={back}
        days={daysWithWorkout(days, shownWorkout?.id)}
        onClose={onClose}
        progress={shownWorkout && progress?.(shownWorkout)}
        buttons={shownWorkout && workoutButtons?.(shownWorkout)}
      />
    </>
  )
}
