import { useTranslation } from "react-i18next"

import {
  refreshLatestDietDays,
  type DietDay,
  type Workout,
} from "@/api/members"
import { useMyDietDays } from "@/api/my-diet-days"
import { refreshMyWorkouts, useMyWorkouts } from "@/api/my-workouts"
import { AddCard } from "@/components/add-card"
import { DeleteWorkout } from "@/components/delete-workout"
import { DietCardSkeleton } from "@/components/diet-card"
import { LeaveQuestion } from "@/components/leave-question"
import { OwnerButtons } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { WorkoutCard } from "@/components/workout-card"
import { WorkoutForm } from "@/components/workout-form"
import { WorkoutSheet } from "@/components/workout-sheet"
import { daysWithWorkout } from "@/lib/diet-day"
import { useOpened, useOpenedForm } from "@/lib/opened"
import { useDeleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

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
      {workouts.data && <Opened workouts={workouts.data} />}
    </>
  )
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
function Opened({ workouts }: { workouts: Workout[] }) {
  const { parameters, close, setBack, setHasChanges, question } = useOpened()

  const sheet = workouts.find(({ id }) => id === parameters.get("workout"))
  const shownSheet = useLatest(sheet)

  const form = useOpenedForm(parameters, workouts)

  const days = useMyDietDays()
  const { deleting, ask, cancel, isWaiting } = useDeleting<Workout, DietDay>(
    days
  )

  return (
    <>
      <WorkoutSheet
        isOpen={sheet !== undefined}
        workout={shownSheet}
        days={daysWithWorkout(days.data ?? [], shownSheet?.id)}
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
          <WorkoutForm
            key={form.key}
            workout={form.item}
            isCopy={form.isCopy}
            setBack={setBack}
            onChange={setHasChanges}
            onClose={close}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      <DeleteWorkout
        deleting={deleting}
        refresh={async () => {
          refreshLatestDietDays()
          await refreshMyWorkouts()
        }}
        onClose={cancel}
      />
    </>
  )
}
