import { PlusIcon } from "lucide-react"
import type { RefObject } from "react"
import { useController, useWatch, type UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"

import type { Workout } from "@/api/members"
import { Line, Lines } from "@/components/form-lines"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { workoutLineProblem, type DietDayFields } from "@/lib/diet-day-form"
import { textOf } from "@/lib/errors"
import { taskCount } from "@/lib/workout"

type DayWorkoutFieldsProps = {
  form: UseFormReturn<DietDayFields>
  /** Those of the member. */
  workouts: Workout[]
  /** Someone tried to save: what is missing is said. */
  isTried: boolean
  /** The button that creates one, in the place of the day. */
  createRef: RefObject<HTMLButtonElement | null>
  onCreate: () => void
}

/** The workout of a day, with its time. There is only one. */
export function DayWorkoutFields({
  form: { register, control, formState },
  workouts,
  isTried,
  createRef,
  onCreate,
}: DayWorkoutFieldsProps) {
  const { t, i18n } = useTranslation()
  // The one that was just created is chosen before it is in the list.
  const { field: chosen } = useController({
    control,
    name: "workout.workoutId",
  })
  const time = useWatch({ control, name: "workout.time" })
  const workout = workouts.find(({ id }) => id === chosen.value)

  const problem = isTried
    ? workoutLineProblem({ time, workoutId: chosen.value })
    : undefined
  const error = problem ? t(problem) : textOf(formState.errors.root?.workout, t)
  return (
    <fieldset className="grid min-w-0 justify-items-start gap-2.5">
      <legend className="mb-2.5 text-sm font-semibold">
        {t("day.workout")}
      </legend>
      {workouts.length > 0 && (
        <Lines>
          <Line className="grid-cols-[128px_minmax(0,1fr)] pr-3.5 md:grid-cols-[128px_minmax(0,1fr)_76px] md:pl-2">
            <Input
              type="time"
              aria-label={t("day.workoutTime")}
              aria-invalid={isTried && !time}
              {...register("workout.time")}
            />
            <div className="max-md:col-span-full max-md:row-start-2">
              <Select
                aria-label={t("day.workoutOf")}
                aria-invalid={isTried && !chosen.value}
                {...chosen}
              >
                {!workout && <option value="">{t("day.pickWorkout")}</option>}
                {workouts.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
            <span className="text-right whitespace-nowrap text-muted-foreground tabular-nums">
              {workout && taskCount(workout.tasks, i18n)}
            </span>
          </Line>
        </Lines>
      )}
      <Button ref={createRef} data-add="" variant="outline" onClick={onCreate}>
        <PlusIcon />
        {t("workout.addTitle")}
      </Button>
      {error && <ErrorText role="alert">{error}</ErrorText>}
    </fieldset>
  )
}
