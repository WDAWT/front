import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { useDietDays, type DietDay } from "@/api/members"
import { DeleteDietDay } from "@/components/delete-diet-day"
import { DietCardSkeleton } from "@/components/diet-card"
import { DietDayCard } from "@/components/diet-day-card"
import { DietDaySheet } from "@/components/diet-day-sheet"
import { MealSheet } from "@/components/meal-sheet"
import { ProfileGrid } from "@/components/profile-grid"
import { Button } from "@/components/ui/button"
import { mealOfDay } from "@/lib/diet-day"
import { useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useLatest } from "@/lib/use-latest"

/** The days of someone else. */
export function PublicDietDaysPage() {
  const { t } = useTranslation()
  const { userId, username, canDelete, refresh } = usePublicTab()
  const days = useDietDays(userId)
  const { parameters, close, closeMealOfDay } = useOpened()
  const opened = days.data?.find(({ id }) => id === parameters.get("day"))
  const shown = useLatest(opened)
  const meal = mealOfDay(opened, parameters.get("meal"))
  const shownMeal = useLatest(meal)
  const [deleting, setDeleting] = useState<DietDay>()

  return (
    <>
      <ProfileGrid
        query={days}
        isWaiting={!username}
        skeleton={<DietCardSkeleton />}
        empty={
          <p className="text-muted-foreground">
            {t("profile.noDays", { username })}
          </p>
        }
      >
        {(day) => <DietDayCard day={day} />}
      </ProfileGrid>
      <DietDaySheet
        isOpen={opened !== undefined}
        day={shown}
        onClose={close}
        buttons={
          canDelete && (
            <Button
              variant="outline-destructive"
              onClick={() => {
                close()
                setDeleting(shown)
              }}
              className="md:mr-auto"
            >
              <Trash2Icon />
              {t("common.delete")}
            </Button>
          )
        }
      >
        <MealSheet
          isOpen={meal !== undefined}
          meal={shownMeal}
          onClose={closeMealOfDay}
        />
      </DietDaySheet>
      <DeleteDietDay
        day={deleting}
        isOfSomeoneElse
        refresh={refresh}
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}
