import { useTranslation } from "react-i18next"

import type { DietDay, Workout } from "@/api/members"
import { deleteWorkout } from "@/api/my-workouts"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { daysWithWorkout } from "@/lib/diet-day"
import { listText } from "@/lib/text"
import type { Deleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

type DeleteWorkoutProps = {
  /** Asks before it deletes this workout, that some days lose. Nothing to ask without it. */
  deleting?: Deleting<Workout, DietDay>
  /** An admin deletes the one of someone else, and cannot pick another one for its days. */
  isOfSomeoneElse?: boolean
  /** It was already validated: what was done of it stays. */
  wasDone?: boolean
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  /** Closes what showed it. */
  onDeleted: () => void
  onClose: () => void
}

export function DeleteWorkout({
  deleting,
  isOfSomeoneElse,
  wasDone,
  refresh,
  onDeleted,
  onClose,
}: DeleteWorkoutProps) {
  const { t, i18n } = useTranslation()
  const shown = useLatest(deleting)
  if (!shown) return null
  const { item: workout, holders } = shown
  const days = daysWithWorkout(holders, workout.id).map(({ name }) => name)

  const keeps = wasDone ? ` ${t("workout.deleteKeeps")}` : ""
  const text = {
    count: days.length,
    days: listText(days, i18n.language),
    keeps,
  }

  return (
    <DeleteQuestion
      isOpen={deleting !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: workout.name })}
      text={
        days.length === 0
          ? t("workout.deleteUnused", { keeps })
          : isOfSomeoneElse
            ? t("workout.deleteUsedAdmin", text)
            : t("workout.deleteUsed", text)
      }
      onConfirm={async () => {
        await deleteWorkout(workout.id)
        await refresh()
        showToast(t("workout.deleted"))
        onClose()
        onDeleted()
      }}
      onOutdated={refresh}
    />
  )
}
