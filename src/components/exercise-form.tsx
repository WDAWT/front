import { MergeIcon } from "lucide-react"
import { useState } from "react"
import { useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import { addExercise, editExercise, mergeExercise } from "@/api/my-exercises"
import { refreshMyWorkouts } from "@/api/my-workouts"
import { LeaveQuestion } from "@/components/leave-question"
import { MuscleSelect } from "@/components/muscle-select"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
} from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { Warning } from "@/components/warning"
import { errorKey, textOf } from "@/lib/errors"
import {
  guessMuscle,
  withName,
  type Exercise,
  type Muscle,
} from "@/lib/exercise"
import { nameError } from "@/lib/supplement-form"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type ExerciseFormProps = {
  isOpen: boolean
  /** The one to rename, or nothing to create one. */
  exercise?: Exercise
  /** All those of the member. */
  exercises: Exercise[]
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  /** Where the focus goes: this one may be another one by then. */
  finalFocus: () => HTMLElement | null
}

type Fields = { name: string }

/** A small dialog above the list. With the name of another one, the two become one. */
export function ExerciseForm({
  isOpen,
  exercise: current,
  exercises,
  onChange,
  onClose,
  finalFocus,
}: ExerciseFormProps) {
  const { t } = useTranslation()
  // As it was when the form opened: the list changes before it closes.
  const [exercise] = useState(current)
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<Fields>({ defaultValues: { name: exercise?.name ?? "" } })
  const typed = useWatch({ control, name: "name" }).trim()

  const [others] = useState(() =>
    exercises.filter(({ id }) => id !== exercise?.id)
  )
  // One that left the list still has its curve, and only the API knows it.
  const [formerName, setFormerName] = useState<string>()
  const twin =
    withName(others, typed) ??
    (formerName === typed ? { name: typed } : undefined)
  const [chosen, setChosen] = useState<Muscle | null>()
  const guessed = guessMuscle(typed)
  const muscle = chosen === undefined ? (guessed ?? null) : chosen

  useUnsaved(isOpen && isDirty, onChange)
  const isShown = useIsShown()
  const [isAsking, setIsAsking] = useState(false)
  function leave(reason?: string) {
    if (!isDirty) onClose()
    // A click beside what was typed is often a mistake.
    else if (reason !== "outside-press") setIsAsking(true)
  }

  async function save({ name }: Fields) {
    // The other one already has its curve.
    if (twin && !exercise) return
    try {
      if (!exercise) await addExercise({ name: name.trim(), muscle })
      else if (twin) await mergeExercise(exercise.id, twin.name)
      else if (isDirty) await editExercise(exercise.id, { name: name.trim() })
      await refreshMyWorkouts()
      showToast(
        t(
          !exercise
            ? "exercise.created"
            : twin
              ? "exercise.merged"
              : "exercise.renamed"
        )
      )
      if (isShown.current) onClose()
    } catch (error) {
      const message = errorKey(error)
      if (error instanceof ApiError && error.code === "exercise_exists") {
        if (exercise) setFormerName(name.trim())
        else setError("name", { message })
        await refreshMyWorkouts()
      } else {
        showErrorToast(t(message))
        if (isOutdated(error)) await refreshMyWorkouts()
      }
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(_, { reason }) => leave(reason)}>
      <DialogContent isSmall finalFocus={finalFocus}>
        <form
          noValidate
          onSubmit={(event) => void handleSubmit(save)(event)}
          className="flex min-h-0 grow flex-col"
        >
          <DialogHeader>
            {t(exercise ? "exercise.renameTitle" : "exercise.create")}
          </DialogHeader>
          <DialogBody>
            <Field label={t("form.name")} error={textOf(errors.name, t)}>
              <Input
                maxLength={100}
                autoComplete="off"
                placeholder={t("task.exerciseExample")}
                {...register("name", { validate: nameError })}
              />
            </Field>
            {!exercise && !twin && (
              <Field
                label={t("exercise.muscleWorked")}
                hint={t(
                  guessed && chosen === undefined
                    ? "exercise.guessed"
                    : "exercise.onlyOne"
                )}
              >
                <MuscleSelect
                  value={muscle}
                  onChange={setChosen}
                  none={t("muscle.toPick")}
                />
              </Field>
            )}
            {twin ? (
              <Warning role="status" icon={MergeIcon}>
                <b className="block text-base font-strong">
                  {t("exercise.exists", { name: twin.name })}
                </b>
                {exercise
                  ? t("exercise.mergeText", {
                      name: twin.name,
                      count: exercise.times_done,
                    })
                  : t("exercise.existsText")}
              </Warning>
            ) : (
              <p className="text-hint text-muted-foreground">
                {t(exercise ? "exercise.renameHint" : "exercise.createHint")}
              </p>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => leave()}>
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              isPending={isSubmitting}
              disabled={twin !== undefined && !exercise}
            >
              {t(
                !exercise
                  ? "common.create"
                  : twin
                    ? "exercise.merge"
                    : "exercise.rename"
              )}
            </Button>
          </DialogFooter>
        </form>
        <LeaveQuestion
          question={
            isAsking
              ? { stay: () => setIsAsking(false), leave: onClose }
              : undefined
          }
        />
      </DialogContent>
    </Dialog>
  )
}
