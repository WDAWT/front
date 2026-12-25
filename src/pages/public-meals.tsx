import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { useDietDays, useMeals } from "@/api/members"
import { DeleteMeal, type MealToDelete } from "@/components/delete-meal"
import { DietCardSkeleton } from "@/components/diet-card"
import { MealCard } from "@/components/meal-card"
import { MealSheet } from "@/components/meal-sheet"
import { ProfileGrid } from "@/components/profile-grid"
import { Button } from "@/components/ui/button"
import { daysWithMeal } from "@/lib/diet-day"
import { useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useLatest } from "@/lib/use-latest"

/** The meals of someone else. */
export function PublicMealsPage() {
  const { t } = useTranslation()
  const { userId, username, canDelete, refresh } = usePublicTab()
  const meals = useMeals(userId)
  // Only the question of an admin names them.
  const days = useDietDays(userId, { enabled: canDelete })
  const { parameters, close } = useOpened()
  const opened = meals.data?.find(({ id }) => id === parameters.get("meal"))
  const shown = useLatest(opened)
  const [deleting, setDeleting] = useState<MealToDelete>()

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
        isOpen={opened !== undefined}
        meal={shown}
        onClose={close}
        buttons={
          canDelete &&
          shown && (
            <Button
              variant="outline-destructive"
              onClick={() => {
                close()
                setDeleting({
                  ...shown,
                  days: daysWithMeal(days.data ?? [], shown.id).map(
                    ({ name }) => name
                  ),
                })
              }}
              className="md:mr-auto"
            >
              <Trash2Icon />
              {t("common.delete")}
            </Button>
          )
        }
      />
      <DeleteMeal
        meal={deleting}
        refresh={refresh}
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}
