import { CircleAlertIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import { refreshMyCard } from "@/api/me"
import {
  refreshLatestDietDays,
  type DietDay,
  type Meal,
  type Workout,
} from "@/api/members"
import { addDietDay, editDietDay, refreshMyDietDays } from "@/api/my-diet-days"
import { refreshMyMeals } from "@/api/my-meals"
import { refreshMyWorkouts } from "@/api/my-workouts"
import { DayKindChoice } from "@/components/day-kind-choice"
import { DayMealFields } from "@/components/day-meal-fields"
import { DayWorkoutFields } from "@/components/day-workout-fields"
import { FormTotal } from "@/components/form-total"
import { LargeHoursRack } from "@/components/hours-rack"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { Warning } from "@/components/warning"
import { WorkoutForm } from "@/components/workout-form"
import { WorkoutTotal } from "@/components/workout-total"
import { holdsMeals, holdsWorkout, type DayKind } from "@/lib/diet-day"
import {
  dietDayFieldsOf,
  dietDayOf,
  dietDayTotals,
  isComplete,
  leavingText,
  type DietDayFields,
} from "@/lib/diet-day-form"
import { errorKey, textOf } from "@/lib/errors"
import { dayLink, useOpenOnPage, type SetBack } from "@/lib/opened"
import { nameError } from "@/lib/supplement-form"
import { copyName } from "@/lib/text"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

/** Where to say what the API refuses about the content. */
const PARTS: Record<string, "meals" | "workout"> = {
  empty_day: "meals",
  repeated_meal: "meals",
  missing_workout: "workout",
}

type DietDayFormProps = {
  /** The one to edit or to copy, or nothing to create one. */
  day?: DietDay
  /** Creates another one, with the same content. */
  isCopy?: boolean
  /** Those of the member. */
  meals: Meal[]
  workouts: Workout[]
  /** The form of a workout is a step above this one. */
  setBack: SetBack
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: () => void
}

/** The inside of a dialog. */
export function DietDayForm({
  day: current,
  isCopy = false,
  meals,
  workouts,
  setBack,
  onChange,
  onClose,
  onSaved,
}: DietDayFormProps) {
  const { t, i18n } = useTranslation()
  const open = useOpenOnPage()
  // As it was when the form opened: only what is typed counts as a change.
  const [day] = useState(current)
  const edited = isCopy ? undefined : day
  const form = useForm<DietDayFields>({
    defaultValues: {
      ...dietDayFieldsOf(day, meals.length > 0 ? "diet" : "training"),
      ...(day && isCopy && { name: copyName(day.name, t) }),
    },
  })
  const { register, control, getValues, setValue, setError, clearErrors } = form
  const { errors, isDirty, isSubmitting } = form.formState
  const fields = useWatch({ control }) as DietDayFields
  const { kind } = fields

  const [isCreating, setIsCreating] = useState(false)
  const [isWorkoutChanged, setIsWorkoutChanged] = useState(false)
  useUnsaved(isDirty || isWorkoutChanged, onChange)
  const isShown = useIsShown()

  // What is missing for one kind is not for another: each one starts without any error.
  const [isTried, setIsTried] = useState(false)
  function changeKind(kind: DayKind) {
    setValue("kind", kind, { shouldDirty: true })
    setIsTried(false)
    clearErrors()
  }

  // Its day asks for another one.
  useEffect(() => {
    const id = getValues("workout.workoutId")
    if (id && !workouts.some((workout) => workout.id === id)) {
      setValue("workout.workoutId", "", { shouldDirty: true })
    }
  }, [workouts, getValues, setValue])

  const createButton = useRef<HTMLButtonElement>(null)
  function closeWorkout() {
    flushSync(() => setIsCreating(false))
    createButton.current?.focus()
  }

  const element = useRef<HTMLFormElement>(null)
  async function save(fields: DietDayFields) {
    if (!isComplete(fields)) {
      const part = element.current!.querySelector("fieldset:has([role=alert])")!
      // On a phone, it can be further down, with no field to lead there.
      part.querySelector("[role=alert]")!.scrollIntoView({ block: "nearest" })
      part
        .querySelector<HTMLElement>("[aria-invalid=true], [data-add]")
        ?.focus()
      return
    }
    try {
      if (edited) {
        if (isDirty) await editDietDay(edited.id, dietDayOf(fields))
        await refreshMyDietDays()
        showToast(t("common.saved"))
      } else {
        const { id } = await addDietDay(dietDayOf(fields))
        await Promise.all([refreshMyDietDays(), refreshMyCard()])
        showToast(t("day.added"), {
          label: t("common.view"),
          onClick: () => open(dayLink(id), "/me/days"),
        })
      }
      refreshLatestDietDays()
      if (isShown.current) {
        onChange(false)
        onSaved()
      }
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : ""
      if (Object.hasOwn(PARTS, code)) {
        setError(`root.${PARTS[code]}`, { message })
      } else {
        showErrorToast(t(message))
        // The day, one of the meals, or the workout.
        if (isOutdated(error) || code === "invalid_input") {
          await Promise.all([refreshMyMeals(), refreshMyWorkouts()])
        }
      }
    }
  }

  if (isCreating) {
    return (
      <WorkoutForm
        setBack={setBack}
        onChange={setIsWorkoutChanged}
        onClose={closeWorkout}
        onAdded={({ id }) => {
          setValue("workout.workoutId", id, { shouldDirty: true })
          closeWorkout()
        }}
      />
    )
  }

  const hasMeals = holdsMeals(kind)
  const hasWorkout = holdsWorkout(kind)
  const leaving = edited && leavingText(edited, kind, i18n)
  const workout = workouts.find(({ id }) => id === fields.workout.workoutId)
  return (
    <form
      ref={element}
      noValidate
      onSubmit={(event) => {
        flushSync(() => setIsTried(true))
        void form.handleSubmit(save)(event)
      }}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader>
        {t(edited ? "day.editTitle" : "day.addTitle")}
      </DialogHeader>
      <DialogBody>
        <DayKindChoice kind={kind} onChange={changeKind} />
        <Field label={t("form.name")} error={textOf(errors.name, t)}>
          <Input
            maxLength={100}
            autoComplete="off"
            placeholder={t("day.nameExample")}
            {...register("name", { validate: nameError })}
          />
        </Field>
        <div className="rounded-panel bg-muted p-4 md:p-5">
          <LargeHoursRack
            isOnMuted
            times={
              hasMeals
                ? fields.meals.map(({ time }) => time).filter(Boolean)
                : []
            }
            workoutTime={hasWorkout ? fields.workout.time : undefined}
          />
        </div>
        {hasWorkout && (
          <DayWorkoutFields
            form={form}
            workouts={workouts}
            isTried={isTried}
            createRef={createButton}
            onCreate={() => {
              // Its form would stay in the place of this one, which is about to close.
              if (!isSubmitting) setIsCreating(true)
            }}
          />
        )}
        {hasMeals && (
          <DayMealFields form={form} meals={meals} isTried={isTried} />
        )}
        {leaving && (
          <Warning role="status" icon={CircleAlertIcon}>
            {leaving}
          </Warning>
        )}
        <Field label={t("day.notes")} isOptional>
          <Textarea
            maxLength={2000}
            rows={2}
            placeholder={t("day.notesExample")}
            {...register("description")}
          />
        </Field>
      </DialogBody>
      {hasMeals ? (
        <FormTotal totals={dietDayTotals(fields.meals, meals)} />
      ) : (
        workout && <WorkoutTotal tasks={workout.tasks} />
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isSubmitting}>
          {t(edited ? "common.save" : "day.submitAdd")}
        </Button>
      </DialogFooter>
    </form>
  )
}
