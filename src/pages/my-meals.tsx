import { useMyMeals } from "@/api/my-meals"
import { DietCardSkeleton } from "@/components/diet-card"
import { MealCard } from "@/components/meal-card"
import { MealSheet } from "@/components/meal-sheet"
import { ProfileGrid } from "@/components/profile-grid"
import { useOpened } from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"

/** The second tab of your own profile. */
export function MyMealsPage() {
  const meals = useMyMeals()
  const { parameters, close } = useOpened()
  const opened = meals.data?.find(({ id }) => id === parameters.get("meal"))
  const shown = useLatest(opened)

  return (
    <>
      <ProfileGrid query={meals} skeleton={<DietCardSkeleton />}>
        {(meal) => <MealCard meal={meal} />}
      </ProfileGrid>
      <MealSheet isOpen={opened !== undefined} meal={shown} onClose={close} />
    </>
  )
}
