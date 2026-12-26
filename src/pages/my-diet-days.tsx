import { useState } from "react"
import { useTranslation } from "react-i18next"

import { refreshMyCard } from "@/api/me"
import { refreshLatestDietDays, type DietDay, type Meal } from "@/api/members"
import { refreshMyDietDays, useMyDietDays } from "@/api/my-diet-days"
import { useMyMeals } from "@/api/my-meals"
import { AddCard } from "@/components/add-card"
import { DeleteDietDay } from "@/components/delete-diet-day"
import { DietCardSkeleton } from "@/components/diet-card"
import { DietDayCard } from "@/components/diet-day-card"
import { DietDayForm } from "@/components/diet-day-form"
import { DietDaySheet } from "@/components/diet-day-sheet"
import { EmptyDay } from "@/components/empty-day"
import { LeaveQuestion } from "@/components/leave-question"
import { MealSheet } from "@/components/meal-sheet"
import { OwnerButtons } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { ReorderDays } from "@/components/reorder-days"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { mealOfDay } from "@/lib/diet-day"
import { ADD_LINK, onPage, useOpened, useOpenedForm } from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"

/** The fourth tab of your own profile. */
export function MyDietDaysPage() {
  const { t } = useTranslation()
  const days = useMyDietDays()
  // What the forms propose.
  const meals = useMyMeals()
  const isReady = days.data !== undefined && meals.data !== undefined

  const noMeal = meals.data?.length === 0 && (
    <Card>
      <EmptyDay
        title={t("day.needsTitle")}
        text={t("day.needsText")}
        link={onPage(ADD_LINK, "/me/meals", "/me/days")}
      >
        {t("meal.addTitle")}
      </EmptyDay>
    </Card>
  )

  return (
    <>
      <ProfileGrid
        query={{
          data: isReady ? days.data : undefined,
          error: days.error ?? meals.error,
          refetch: () => Promise.all([days.refetch(), meals.refetch()]),
        }}
        skeleton={<DietCardSkeleton />}
        first={!noMeal && <AddCard>{t("day.addTitle")}</AddCard>}
        empty={noMeal}
      >
        {(day) => <DietDayCard day={day} />}
      </ProfileGrid>
      {/* The days stay when their last meal is deleted. */}
      {noMeal && !!days.data?.length && <div className="mt-3.5">{noMeal}</div>}
      {isReady && <Opened days={days.data} meals={meals.data} />}
    </>
  )
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
function Opened({ days, meals }: { days: DietDay[]; meals: Meal[] }) {
  const { parameters, close, closeAboveDay, setHasChanges, question } =
    useOpened()

  const sheet = days.find(({ id }) => id === parameters.get("day"))
  const shownSheet = useLatest(sheet)
  const meal = mealOfDay(sheet, parameters.get("meal"))
  const shownMeal = useLatest(meal)

  const form = useOpenedForm(parameters, days)
  const [deleting, setDeleting] = useState<DietDay>()

  return (
    <>
      <DietDaySheet
        isOpen={sheet !== undefined}
        day={shownSheet}
        onClose={close}
        buttons={
          shownSheet && (
            <OwnerButtons
              id={shownSheet.id}
              onDelete={() => {
                close()
                setDeleting(shownSheet)
              }}
            />
          )
        }
      >
        <MealSheet
          isOpen={meal !== undefined}
          meal={shownMeal}
          onClose={closeAboveDay}
        />
      </DietDaySheet>
      <Dialog
        // Without any meal, there is nothing to put in a day.
        open={form.isOpen && meals.length > 0}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent isFull className="md:max-w-180">
          <DietDayForm
            key={form.key}
            day={form.item}
            isCopy={form.isCopy}
            meals={meals}
            onChange={setHasChanges}
            onClose={close}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <Dialog
        open={parameters.has("reorder") && days.length > 1}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent className="md:max-w-120">
          <ReorderDays days={days} onChange={setHasChanges} onClose={close} />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <DeleteDietDay
        day={deleting}
        refresh={async () => {
          refreshLatestDietDays()
          await Promise.all([refreshMyDietDays(), refreshMyCard()])
        }}
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}
