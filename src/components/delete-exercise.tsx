import { useTranslation } from "react-i18next"

import { deleteExercise } from "@/api/my-exercises"
import { refreshMyWorkouts } from "@/api/my-workouts"
import { DeleteQuestion } from "@/components/delete-question"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogContent } from "@/components/ui/dialog"
import { showToast } from "@/components/ui/toast"
import type { Exercise } from "@/lib/exercise"
import { listText } from "@/lib/text"
import { useLatest } from "@/lib/use-latest"

type DeleteExerciseProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  exercise?: Exercise
  onClose: () => void
  /** Once this one is deleted, or kept. */
  finalFocus: (id: string) => HTMLElement | null
}

/**
 * An exercise that a workout uses stays. One that was done leaves the list, and its history stays.
 * One that was never done is deleted.
 */
export function DeleteExercise({
  exercise,
  onClose,
  finalFocus,
}: DeleteExerciseProps) {
  const { t, i18n } = useTranslation()
  const shown = useLatest(exercise)
  if (!shown) return null

  const { id, name, workouts, times_done } = shown
  const isOpen = exercise !== undefined
  if (workouts.length > 0) {
    return (
      <AlertDialog open={isOpen} onOpenChange={onClose}>
        <AlertDialogContent
          title={t("exercise.usedTitle", { name })}
          text={t("exercise.usedText", {
            count: workouts.length,
            workouts: listText(workouts, i18n.language),
          })}
          finalFocus={() => finalFocus(id)}
        >
          <Button variant="outline" onClick={onClose}>
            {t("common.close")}
          </Button>
        </AlertDialogContent>
      </AlertDialog>
    )
  }
  const isDone = times_done > 0
  return (
    <DeleteQuestion
      isOpen={isOpen}
      onClose={onClose}
      title={t(isDone ? "exercise.hideTitle" : "exercise.deleteTitle", {
        name,
      })}
      text={t(isDone ? "exercise.hideText" : "exercise.deleteText")}
      action={t(isDone ? "common.remove" : "common.delete")}
      onConfirm={async () => {
        await deleteExercise(id)
        await refreshMyWorkouts()
        showToast(t(isDone ? "exercise.hidden" : "exercise.deleted"))
        onClose()
      }}
      onOutdated={refreshMyWorkouts}
      finalFocus={() => finalFocus(id)}
    />
  )
}
