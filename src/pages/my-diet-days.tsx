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
import { refreshMyMeals, useMyMeals } from "@/api/my-meals"
import { useLastLog } from "@/api/my-workout-logs"
import { refreshMyWorkouts, useMyWorkouts } from "@/api/my-workouts"
import { AddCard } from "@/components/add-card"
import { DayContentSheets } from "@/components/day-content-sheets"
import { DeleteDietDay } from "@/components/delete-diet-day"
import { DeleteMeal } from "@/components/delete-meal"
import { DeleteWorkout } from "@/components/delete-workout"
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
import { ValidateWorkout } from "@/components/validate-workout"
import { dayOf } from "@/lib/dates"
import {
  ADD_LINK,
  editLink,
  isUpToDate,
  onPage,
  useNothingOpened,
  useOpened,
  useOpenedForm,
} from "@/lib/opened"
import type { Deleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"
import { useNow } from "@/lib/use-now"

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
          isReady={meals.isFetchedAfterMount && workouts.isFetchedAfterMount}
          isUpToDate={[days, meals, workouts].every(isUpToDate)}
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
  isReady,
  isUpToDate,
}: {
  days: DietDay[]
  meals: Meal[]
  workouts: Workout[]
  /** With old lists, the form would take what is new out of its day. */
  isReady: boolean
  isUpToDate: boolean
}) {
  const {
    parameters,
    close,
    goBack,
    closeSaved,
    setBack,
    setHasChanges,
    question,
  } = useOpened()

  const sheet = days.find(({ id }) => id === parameters.get("day"))
  const shownSheet = useLatest(sheet)

  const form = useOpenedForm(parameters, days, {
    // There would be nothing to put in it.
    canAdd: meals.length > 0 || workouts.length > 0,
  })
  const canReorder = days.length > 1
  const isMissing =
    (parameters.has("day") && !sheet) ||
    (parameters.has("reorder") && !canReorder)
  useNothingOpened(isUpToDate && (isMissing || form.isMissing), closeSaved)

  const [deleting, setDeleting] = useState<DietDay>()
  const [meal, setMeal] = useState<Deleting<Meal, DietDay>>()
  const [workout, setWorkout] = useState<Deleting<Workout, DietDay>>()
  const isAsking = Boolean(deleting ?? meal ?? workout)

  const today = dayOf(useNow())
  const { data: last } = useLastLog(parameters.get("workout") ?? undefined)

  return (
    <>
      <DietDaySheet
        // The question takes its place, and it comes back without an answer.
        isOpen={sheet !== undefined && !isAsking}
        day={shownSheet}
        editLink={shownSheet && editLink(shownSheet.id)}
        onClose={close}
        buttons={
          shownSheet && (
            <OwnerButtons
              id={shownSheet.id}
              page="/me/days"
              onDelete={() => setDeleting(shownSheet)}
            />
          )
        }
      >
        <DayContentSheets
          day={sheet}
          days={days}
          parameters={parameters}
          onBack={goBack}
          onClose={close}
          mealButtons={(item) => (
            <OwnerButtons
              id={item.id}
              page="/me/meals"
              onDelete={() => setMeal({ item, holders: days })}
            />
          )}
          workoutButtons={(item) => (
            <OwnerButtons
              id={item.id}
              page="/me/workouts"
              onDelete={() => setWorkout({ item, holders: days })}
            />
          )}
          progress={(workout) => (
            <ValidateWorkout workout={workout} last={last} today={today} />
          )}
        />
      </DietDaySheet>
      <Dialog
        open={form.isOpen && isReady}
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
            onClose={goBack}
            onSaved={closeSaved}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <Dialog
        open={parameters.has("reorder") && canReorder}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent className="md:max-w-120">
          <ReorderDays
            days={days}
            onChange={setHasChanges}
            onClose={goBack}
            onSaved={closeSaved}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <DeleteDietDay
        day={deleting}
        refresh={async () => {
          refreshLatestDietDays()
          await Promise.all([refreshMyDietDays(), refreshMyCard()])
        }}
        onDeleted={closeSaved}
        onClose={() => setDeleting(undefined)}
      />
      {/* The day stays, without it. */}
      <DeleteMeal
        deleting={meal}
        refresh={() => Promise.all([refreshMyMeals(), refreshMyCard()])}
        onDeleted={closeSaved}
        onClose={() => setMeal(undefined)}
      />
      <DeleteWorkout
        deleting={workout}
        wasDone={Boolean(last)}
        refresh={async () => {
          refreshLatestDietDays()
          await refreshMyWorkouts()
        }}
        onDeleted={closeSaved}
        onClose={() => setWorkout(undefined)}
      />
    </>
  )
}
