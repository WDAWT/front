import { useState } from "react"
import { useTranslation } from "react-i18next"

import { refreshMyCard } from "@/api/me"
import {
  refreshLatestDietDays,
  type DietDay,
  type Meal,
  type Workout,
} from "@/api/members"
import { refreshMyDietDays, useMyDietDays } from "@/api/my-diet-days"
import { useMyMeals } from "@/api/my-meals"
import { useMyWorkouts } from "@/api/my-workouts"
import { AddCard } from "@/components/add-card"
import { DayContentSheets } from "@/components/day-content-sheets"
import { DeleteDietDay } from "@/components/delete-diet-day"
import { DietCardSkeleton } from "@/components/diet-card"
import { DietDayCard } from "@/components/diet-day-card"
import { DietDayForm } from "@/components/diet-day-form"
import { DietDaySheet } from "@/components/diet-day-sheet"
import { EmptyDay } from "@/components/empty-day"
import { LeaveQuestion } from "@/components/leave-question"
import { OwnerButtons } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { ReorderDays } from "@/components/reorder-days"
import { Card } from "@/components/ui/card"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import {
  ADD_LINK,
  editLink,
  onPage,
  useOpened,
  useOpenedForm,
} from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"

/** The fourth tab of your own profile. */
export function MyDietDaysPage() {
  const { t } = useTranslation()
  const days = useMyDietDays()
  // What the forms propose.
  const meals = useMyMeals()
  const workouts = useMyWorkouts()
  const isReady = days.data && meals.data && workouts.data

  const isBlank = !meals.data?.length && !workouts.data?.length
  const blank = isReady && isBlank && (
    <Card>
      <EmptyDay
        title={t("day.needsTitle")}
        text={t("day.needsText")}
        steps={[
          {
            label: t("meal.addTitle"),
            link: onPage(ADD_LINK, "/me/meals", "/me/days"),
          },
          {
            label: t("workout.addTitle"),
            link: onPage(ADD_LINK, "/me/workouts", "/me/days"),
          },
        ]}
      />
    </Card>
  )

  return (
    <>
      <ProfileGrid
        query={{
          data: isReady ? days.data : undefined,
          error: days.error ?? meals.error ?? workouts.error,
          refetch: () =>
            Promise.all([days.refetch(), meals.refetch(), workouts.refetch()]),
        }}
        skeleton={<DietCardSkeleton />}
        first={!blank && <AddCard>{t("day.addTitle")}</AddCard>}
        empty={blank}
      >
        {(day) => <DietDayCard day={day} />}
      </ProfileGrid>
      {/* The days stay when what they hold is deleted. */}
      {blank && days.data.length > 0 && <div className="mt-3.5">{blank}</div>}
      {isReady && (
        <Opened
          days={days.data}
          meals={meals.data}
          workouts={workouts.data}
          isUpToDate={meals.isFetchedAfterMount && workouts.isFetchedAfterMount}
        />
      )}
    </>
  )
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
function Opened({
  days,
  meals,
  workouts,
  isUpToDate,
}: {
  days: DietDay[]
  meals: Meal[]
  workouts: Workout[]
  /** With old lists, the form would take what is new out of its day. */
  isUpToDate: boolean
}) {
  const { parameters, close, closeAboveDay, setBack, setHasChanges, question } =
    useOpened()

  const sheet = days.find(({ id }) => id === parameters.get("day"))
  const shownSheet = useLatest(sheet)

  const form = useOpenedForm(parameters, days, {
    // There would be nothing to put in it.
    canAdd: meals.length > 0 || workouts.length > 0,
  })
  const [deleting, setDeleting] = useState<DietDay>()

  return (
    <>
      <DietDaySheet
        isOpen={sheet !== undefined}
        day={shownSheet}
        editLink={shownSheet && editLink(shownSheet.id)}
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
        <DayContentSheets
          day={sheet}
          days={days}
          parameters={parameters}
          onClose={closeAboveDay}
        />
      </DietDaySheet>
      <Dialog
        open={form.isOpen && isUpToDate}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent isFull className="md:max-w-180">
          <DietDayForm
            key={form.key}
            day={form.item}
            isCopy={form.isCopy}
            meals={meals}
            workouts={workouts}
            setBack={setBack}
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
