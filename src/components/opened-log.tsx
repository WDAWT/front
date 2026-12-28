import { useState } from "react"
import { useTranslation } from "react-i18next"

import { refreshMyTraining } from "@/api/my-training"
import { deleteWorkoutLog } from "@/api/my-workout-logs"
import { useMyWorkouts } from "@/api/my-workouts"
import { DeleteQuestion } from "@/components/delete-question"
import { LeaveQuestion } from "@/components/leave-question"
import { LogForm } from "@/components/log-form"
import { LogSheet } from "@/components/log-sheet"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import type { SheetBack } from "@/components/ui/sheet"
import { showToast } from "@/components/ui/toast"
import { shortDate } from "@/lib/dates"
import type { WorkoutLog } from "@/lib/log"
import {
  editLink,
  editLogLink,
  isUpToDate,
  logLink,
  useNothingOpened,
  useOpenedForm,
  type useOpened,
} from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"
import { useOpenedLog, type SavedLog } from "@/lib/use-opened-log"

/**
 * The name of the address that corrects one. Where the workouts are, `edit` is already taken: it
 * changes the workout.
 */
type EditName = "edit" | "edit-log"

type OpenedLogProps = {
  /** The one that the address opens here. */
  id: string | null
  /** Those that the page already has. */
  known: WorkoutLog[]
  saved?: SavedLog
  /** The day in Paris. */
  today: string
  editName: EditName
  /** To the workout under it. */
  back?: SheetBack
  onClose: (reason: string) => void
  onDeleted: () => void
}

/** The sheet of a validated workout, and the question before it is deleted. */
export function OpenedLog({
  id,
  known,
  saved,
  today,
  editName,
  back,
  onClose,
  onDeleted,
}: OpenedLogProps) {
  const { t, i18n } = useTranslation()
  const { log, isGone } = useOpenedLog(id, known)
  useNothingOpened(isGone, onDeleted)
  const isReading = log !== undefined
  // While it closes, it still says the same.
  const shown = useLatest(log)
  const shownSaved = useLatest(isReading ? (saved ?? "read") : undefined)

  // The question takes the place of the sheet, which comes back without an answer.
  const [isDeleting, setIsDeleting] = useState(false)
  if (isDeleting && !isReading) setIsDeleting(false)

  return (
    <>
      <LogSheet
        isOpen={isReading && !isDeleting}
        log={shown}
        saved={shownSaved === "read" ? undefined : shownSaved}
        today={today}
        back={back}
        editLink={
          shown && (editName === "edit" ? editLink : editLogLink)(shown.id)
        }
        onDelete={() => setIsDeleting(true)}
        onClose={onClose}
      />
      {shown && (
        <DeleteQuestion
          isOpen={isDeleting && isReading}
          onClose={() => setIsDeleting(false)}
          title={t("log.deleteTitle", {
            name: shown.workout_name,
            day: shortDate(shown.done_on, i18n.language, today),
          })}
          text={t("log.deleteText")}
          onConfirm={async () => {
            await deleteWorkoutLog(shown.id)
            await refreshMyTraining()
            showToast(t("log.deleted"))
            onDeleted()
          }}
          onOutdated={refreshMyTraining}
        />
      )}
    </>
  )
}

type OpenedLogFormProps = Pick<
  OpenedLogProps,
  "known" | "today" | "editName"
> & {
  opened: ReturnType<typeof useOpened>
  onSaved: (id: string, as: SavedLog) => void
}

/** The form that validates a workout, or that corrects what was validated. */
export function OpenedLogForm({
  opened,
  known,
  today,
  editName,
  onSaved,
}: OpenedLogFormProps) {
  const { parameters, close, goBack, closeSaved, replaceSaved } = opened
  const mine = useMyWorkouts()
  const workouts = mine.data
  const validating = useOpenedForm(parameters, workouts ?? [], {
    canAdd: false,
    names: ["validate"],
  })
  const { log, isGone } = useOpenedLog(parameters.get(editName), known)
  // Its workout says what was planned.
  const editing = useOpenedForm(parameters, log && workouts ? [log] : [], {
    canAdd: false,
    names: [editName],
  })
  useNothingOpened(
    (validating.isMissing && isUpToDate(mine)) || (editing.isMissing && isGone),
    closeSaved
  )

  return (
    <Dialog
      open={validating.isOpen || editing.isOpen}
      onOpenChange={(_, { reason }) => close(reason)}
    >
      <DialogContent isFull className="md:max-w-180">
        {validating.isOpen || !editing.item ? (
          validating.item && (
            <LogForm
              key={validating.key}
              workout={validating.item}
              today={today}
              onChange={opened.setHasChanges}
              onClose={goBack}
              onSaved={({ id }) => {
                onSaved(id, "validated")
                replaceSaved(logLink(id))
              }}
            />
          )
        ) : (
          <LogForm
            key={editing.key}
            log={editing.item}
            workout={workouts?.find(
              ({ id }) => id === editing.item?.workout_id
            )}
            today={today}
            onChange={opened.setHasChanges}
            onClose={goBack}
            onSaved={({ id }) => {
              onSaved(id, "changed")
              // Its sheet is under it, unless a shared link opened the form.
              if (opened.isAbove) closeSaved()
              else replaceSaved(logLink(id))
            }}
          />
        )}
        <LeaveQuestion question={opened.question} />
      </DialogContent>
    </Dialog>
  )
}
