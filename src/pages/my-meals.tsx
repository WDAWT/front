import { useTranslation } from "react-i18next"

import { refreshMyCard } from "@/api/me"
import type { DietDay, Meal } from "@/api/members"
import { useMyDietDays } from "@/api/my-diet-days"
import { refreshMyMeals, useMyMeals } from "@/api/my-meals"
import { AddCard } from "@/components/add-card"
import { DeleteMeal } from "@/components/delete-meal"
import { DietCardSkeleton } from "@/components/diet-card"
import { LeaveQuestion } from "@/components/leave-question"
import { MealCard } from "@/components/meal-card"
import { MealForm } from "@/components/meal-form"
import { MealSheet } from "@/components/meal-sheet"
import { MyFoods } from "@/components/my-foods"
import { OwnerButtons } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { useOpened, useOpenedForm } from "@/lib/opened"
import { useDeleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

/** The second tab of your own profile. */
export function MyMealsPage() {
  const { t } = useTranslation()
  const meals = useMyMeals()

  return (
    <>
      <ProfileGrid
        query={meals}
        skeleton={<DietCardSkeleton />}
        first={<AddCard>{t("meal.addTitle")}</AddCard>}
      >
        {(meal) => <MealCard meal={meal} />}
      </ProfileGrid>
      {meals.data && <Opened meals={meals.data} />}
    </>
  )
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
function Opened({ meals }: { meals: Meal[] }) {
  const { parameters, close, setBack, setHasChanges, question } = useOpened()

  const sheet = meals.find(({ id }) => id === parameters.get("meal"))
  const shownSheet = useLatest(sheet)

  const form = useOpenedForm(parameters, meals)

  const { deleting, ask, cancel, isWaiting } = useDeleting<Meal, DietDay>(
    useMyDietDays()
  )

  return (
    <>
      <MealSheet
        isOpen={sheet !== undefined}
        meal={shownSheet}
        onClose={close}
        buttons={
          shownSheet && (
            <OwnerButtons
              id={shownSheet.id}
              isWaiting={isWaiting}
              onDelete={() => {
                close()
                void ask(shownSheet)
              }}
            />
          )
        }
      />
      <Dialog
        open={form.isOpen}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent isFull className="md:max-w-180">
          <MealForm
            key={form.key}
            meal={form.item}
            isCopy={form.isCopy}
            setBack={setBack}
            onChange={setHasChanges}
            onClose={close}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <MyFoods
        isOpen={parameters.has("foods")}
        setBack={setBack}
        onChange={setHasChanges}
        onClose={close}
      >
        <LeaveQuestion question={question} />
      </MyFoods>
      <DeleteMeal
        deleting={deleting}
        // Its days lose it.
        refresh={() => Promise.all([refreshMyMeals(), refreshMyCard()])}
        onClose={cancel}
      />
    </>
  )
}
