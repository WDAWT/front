import { useMyDietDays } from "@/api/my-diet-days"
import { DietCardSkeleton } from "@/components/diet-card"
import { DietDayCard } from "@/components/diet-day-card"
import { DietDaySheet } from "@/components/diet-day-sheet"
import { MealSheet } from "@/components/meal-sheet"
import { ProfileGrid } from "@/components/profile-grid"
import { mealOfDay } from "@/lib/diet-day"
import { useOpened } from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"

/** The third tab of your own profile. */
export function MyDietDaysPage() {
  const days = useMyDietDays()
  const { parameters, close } = useOpened()
  const opened = days.data?.find(({ id }) => id === parameters.get("day"))
  const shown = useLatest(opened)
  const meal = mealOfDay(opened, parameters.get("meal"))
  const shownMeal = useLatest(meal)

  return (
    <>
      <ProfileGrid query={days} skeleton={<DietCardSkeleton />}>
        {(day) => <DietDayCard day={day} />}
      </ProfileGrid>
      <DietDaySheet isOpen={opened !== undefined} day={shown} onClose={close}>
        <MealSheet
          isOpen={meal !== undefined}
          meal={shownMeal}
          onClose={close}
        />
      </DietDaySheet>
    </>
  )
}
