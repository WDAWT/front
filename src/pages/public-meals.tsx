import { useTranslation } from "react-i18next"

import { useDietDays, useMeals, type DietDay, type Meal } from "@/api/members"
import { DeleteMeal } from "@/components/delete-meal"
import { DietCardSkeleton } from "@/components/diet-card"
import { MealCard } from "@/components/meal-card"
import { MealSheet } from "@/components/meal-sheet"
import { DeleteButton } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { isUpToDate, useNothingOpened, useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useDeleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

/** The meals of someone else. */
export function PublicMealsPage() {
  const { t } = useTranslation()
  const { userId, username, canDelete, refresh } = usePublicTab()
  const meals = useMeals(userId)
  const { parameters, close, closeSaved } = useOpened()
  const opened = meals.data?.find(({ id }) => id === parameters.get("meal"))
  const shown = useLatest(opened)
  useNothingOpened(
    isUpToDate(meals) && parameters.has("meal") && !opened,
    closeSaved
  )
  const { deleting, ask, cancel, isWaiting } = useDeleting<Meal, DietDay>(
    // Only the question of an admin names them.
    useDietDays(userId, { enabled: canDelete })
  )

  return (
    <>
      <ProfileGrid
        query={meals}
        isWaiting={!username}
        skeleton={<DietCardSkeleton />}
        empty={
          <p className="text-muted-foreground">
            {t("profile.noMeals", { username })}
          </p>
        }
      >
        {(meal) => <MealCard meal={meal} />}
      </ProfileGrid>
      <MealSheet
        // The question takes its place, and it comes back without an answer.
        isOpen={opened !== undefined && !deleting}
        meal={shown}
        onClose={close}
        buttons={
          canDelete &&
          shown && (
            <DeleteButton
              isPending={isWaiting}
              onClick={() => void ask(shown)}
            />
          )
        }
      />
      <DeleteMeal
        deleting={deleting}
        refresh={refresh}
        onDeleted={closeSaved}
        onClose={cancel}
      />
    </>
  )
}
