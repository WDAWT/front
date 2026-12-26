import type { DietDay } from "@/api/members"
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
  onClose: () => void
}

/** Above the sheet of a day: one of its meals, or its workout. */
export function DayContentSheets({
  day,
  days,
  parameters,
  onClose,
}: DayContentSheetsProps) {
  const meal = mealOfDay(day, parameters.get("meal"))
  const shownMeal = useLatest(meal)
  const workout = workoutOfDay(day, parameters.get("workout"))
  const shownWorkout = useLatest(workout)

  return (
    <>
      <MealSheet
        isOpen={meal !== undefined}
        meal={shownMeal}
        onClose={onClose}
      />
      <WorkoutSheet
        isOpen={workout !== undefined}
        workout={shownWorkout}
        days={daysWithWorkout(days, shownWorkout?.id)}
        onClose={onClose}
      />
    </>
  )
}
