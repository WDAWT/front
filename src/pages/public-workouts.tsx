import { useTranslation } from "react-i18next"

import {
  useDietDays,
  useWorkouts,
  type DietDay,
  type Workout,
} from "@/api/members"
import { DeleteWorkout } from "@/components/delete-workout"
import { DietCardSkeleton } from "@/components/diet-card"
import { DeleteButton } from "@/components/owner-buttons"
import { ProfileGrid } from "@/components/profile-grid"
import { WorkoutCard } from "@/components/workout-card"
import { WorkoutSheet } from "@/components/workout-sheet"
import { daysWithWorkout } from "@/lib/diet-day"
import { isUpToDate, useNothingOpened, useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useDeleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

/** The workouts of someone else. */
export function PublicWorkoutsPage() {
  const { t } = useTranslation()
  const { userId, username, canDelete, refresh } = usePublicTab()
  const workouts = useWorkouts(userId)
  // Each workout names those that hold it.
  const days = useDietDays(userId)
  const { parameters, close, closeSaved } = useOpened()
  const opened = workouts.data?.find(
    ({ id }) => id === parameters.get("workout")
  )
  const shown = useLatest(opened)
  useNothingOpened(
    isUpToDate(workouts) && parameters.has("workout") && !opened,
    closeSaved
  )
  const { deleting, ask, cancel, isWaiting } = useDeleting<Workout, DietDay>(
    days
  )
  const daysWith = (workout?: Workout) =>
    daysWithWorkout(days.data ?? [], workout?.id)

  return (
    <>
      <ProfileGrid
        query={workouts}
        isWaiting={!username}
        skeleton={<DietCardSkeleton />}
        empty={
          <p className="text-muted-foreground">
            {t("profile.noWorkouts", { username })}
          </p>
        }
      >
        {(workout) => (
          <WorkoutCard workout={workout} days={daysWith(workout)} />
        )}
      </ProfileGrid>
      <WorkoutSheet
        // The question takes its place, and it comes back without an answer.
        isOpen={opened !== undefined && !deleting}
        workout={shown}
        days={daysWith(shown)}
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
      <DeleteWorkout
        deleting={deleting}
        isOfSomeoneElse
        refresh={refresh}
        onDeleted={closeSaved}
        onClose={cancel}
      />
    </>
  )
}
