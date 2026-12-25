import { CopyIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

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
import { ProfileGrid } from "@/components/profile-grid"
import { Button, buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { copyLink, editLink, useOpened, useOpenedForm } from "@/lib/opened"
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
  const { t } = useTranslation()
  const { parameters, close, setBack, setHasChanges, question } = useOpened()
  const { state } = useLocation()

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
            <>
              <Button
                variant="outline-destructive"
                isPending={isWaiting}
                onClick={() => {
                  close()
                  void ask(shownSheet)
                }}
                className="md:mr-auto"
              >
                <Trash2Icon />
                {t("common.delete")}
              </Button>
              <Link
                {...copyLink(shownSheet.id)}
                // In its place: the copy closes on the page, not on the first one.
                replace
                state={state}
                className={buttonVariants({ variant: "outline" })}
              >
                <CopyIcon />
                {t("common.duplicate")}
              </Link>
              <Link
                {...editLink(shownSheet.id)}
                className={buttonVariants({ variant: "outline" })}
              >
                <PencilIcon />
                {t("common.edit")}
              </Link>
            </>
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
