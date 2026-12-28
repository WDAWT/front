import { useTranslation } from "react-i18next"

import {
  refreshLatestDietDays,
  type DietDay,
  type Workout,
} from "@/api/members"
import { useMyDietDays } from "@/api/my-diet-days"
import { useLastLog } from "@/api/my-workout-logs"
import { refreshMyWorkouts, useMyWorkouts } from "@/api/my-workouts"
import { AddCard } from "@/components/add-card"
import { DeleteWorkout } from "@/components/delete-workout"
import { DietCardSkeleton } from "@/components/diet-card"
import { LeaveQuestion } from "@/components/leave-question"
import { MyExercises } from "@/components/my-exercises"
import { OpenedLog, OpenedLogForm } from "@/components/opened-log"
import { OwnerButtons } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { ValidateWorkout } from "@/components/validate-workout"
import { WorkoutCard } from "@/components/workout-card"
import { WorkoutForm } from "@/components/workout-form"
import { WorkoutSheet } from "@/components/workout-sheet"
import { dayOf } from "@/lib/dates"
import { daysWithWorkout } from "@/lib/diet-day"
import {
  isUpToDate,
  useNothingOpened,
  useOpened,
  useOpenedForm,
} from "@/lib/opened"
import { useDeleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"
import { useNow } from "@/lib/use-now"
import { useSavedLog } from "@/lib/use-opened-log"

/** The third tab of your own profile. */
export function MyWorkoutsPage() {
  const { t } = useTranslation()
  const workouts = useMyWorkouts()
  const { data: days = [] } = useMyDietDays()
  const isFirst = workouts.data?.length === 0

  return (
    <>
      <ProfileGrid
        query={workouts}
        skeleton={<DietCardSkeleton />}
        first={
          <AddCard>
            {t(isFirst ? "workout.addFirst" : "workout.addTitle")}
          </AddCard>
        }
      >
        {(workout) => (
          <WorkoutCard
            workout={workout}
            days={daysWithWorkout(days, workout.id)}
          />
        )}
      </ProfileGrid>
      {workouts.data && (
        <Opened workouts={workouts.data} isUpToDate={isUpToDate(workouts)} />
      )}
    </>
  )
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
function Opened({
  workouts,
  isUpToDate,
}: {
  workouts: Workout[]
  isUpToDate: boolean
}) {
  const opened = useOpened()
  const { parameters, close, goBack, closeSaved, setBack } = opened
  const { setHasChanges, question } = opened
  const today = dayOf(useNow())

  const sheet = workouts.find(({ id }) => id === parameters.get("workout"))
  const shownSheet = useLatest(sheet)

  const form = useOpenedForm(parameters, workouts)

  const logId = parameters.get("log")
  // What was validated stays without its workout.
  const isMissing = parameters.has("workout") && !sheet && !logId
  useNothingOpened(isUpToDate && (isMissing || form.isMissing), closeSaved)

  const last = useLastLog(shownSheet?.id)
  const { saved, say } = useSavedLog(logId)
  const logs = {
    known: last.data ? [last.data] : [],
    today,
    editName: "edit-log",
  } as const
  const log = { ...logs, saved, onClose: close, onDeleted: closeSaved }

  const days = useMyDietDays()
  const { deleting, ask, cancel, isWaiting } = useDeleting<Workout, DietDay>(
    days
  )

  return (
    <>
      <WorkoutSheet
        // The question takes its place, and it comes back without an answer.
        isOpen={sheet !== undefined && !deleting}
        workout={shownSheet}
        days={daysWithWorkout(days.data ?? [], shownSheet?.id)}
        onClose={close}
        progress={
          shownSheet && (
            <ValidateWorkout
              workout={shownSheet}
              last={last.data}
              today={today}
            />
          )
        }
        buttons={
          shownSheet && (
            <OwnerButtons
              id={shownSheet.id}
              page="/me/workouts"
              isWaiting={isWaiting}
              onDelete={() => void ask(shownSheet)}
            />
          )
        }
      >
        <OpenedLog
          {...log}
          id={sheet ? logId : null}
          back={shownSheet && { to: shownSheet.name, onClick: goBack }}
        />
      </WorkoutSheet>
      <OpenedLog {...log} id={sheet ? null : logId} />
      <OpenedLogForm {...logs} opened={opened} onSaved={say} />
      <Dialog
        open={form.isOpen}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent isFull className="md:max-w-180">
          <WorkoutForm
            key={form.key}
            workout={form.item}
            isCopy={form.isCopy}
            setBack={setBack}
            onChange={setHasChanges}
            onClose={goBack}
            onSaved={closeSaved}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <MyExercises
        isOpen={parameters.has("exercises")}
        onClose={close}
        onChange={setHasChanges}
      >
        <LeaveQuestion question={question} />
      </MyExercises>
      <DeleteWorkout
        deleting={deleting}
        wasDone={Boolean(last.data)}
        refresh={async () => {
          refreshLatestDietDays()
          await refreshMyWorkouts()
        }}
        onDeleted={closeSaved}
        onClose={cancel}
      />
    </>
  )
}
