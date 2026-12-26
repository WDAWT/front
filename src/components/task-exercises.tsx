import { ArrowDownIcon, PlusIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { MoveButtons, RemoveButton } from "@/components/form-lines"
import {
  ColumnNames,
  CountField,
  RepsInput,
  WeightInput,
  type TaskFieldsProps,
} from "@/components/task-fields"
import { Button } from "@/components/ui/button"
import { ErrorText, Field } from "@/components/ui/field"
import { Input, UnitInput } from "@/components/ui/input"
import {
  isNameMissing,
  LEAST_EXERCISES,
  MOST_EXERCISES,
  restError,
  withExercise,
  withMoved,
  withOneMore,
  withoutExercise,
} from "@/lib/task-form"
import { cn } from "@/lib/utils"

const EXAMPLES = [
  "task.firstExercise",
  "task.secondExercise",
  "task.thirdExercise",
] as const

/** Exercises that follow each other, how many times, and the rest that comes after all of them. */
export function TaskExercises(props: TaskFieldsProps) {
  const { t } = useTranslation()
  const { fields, onChange, isTried } = props
  const { exercises } = fields
  const isCircuit = fields.method === "circuit"
  const rowClassName = isCircuit ? circuitClassName : pairClassName

  return (
    <>
      <div className="grid min-w-0 gap-2.5">
        <ColumnNames className={cn(rowClassName, "max-md:hidden")}>
          <span>{t("task.exercise")}</span>
          <span>{t("task.weight")}</span>
          <span>{t("task.reps")}</span>
        </ColumnNames>
        <ul className="grid gap-2.5">
          {exercises.map((exercise, index) => {
            const rank = index + 1
            const name =
              exercise.name.trim() || t("task.exerciseRank", { rank })
            const line = { ...props, exercise: index, set: 0, name }
            return (
              <li key={index} className="grid min-w-0 gap-2.5">
                {!isCircuit && index > 0 && (
                  <p className="flex items-center gap-1.75 pl-3.25 text-sm text-muted-foreground">
                    <ArrowDownIcon className="size-3.75" />
                    {t("task.thenNoRest")}
                  </p>
                )}
                <div
                  className={cn(
                    rowClassName,
                    isCircuit && "max-md:border-b max-md:pb-3"
                  )}
                >
                  <div className="min-w-0 max-md:col-span-full">
                    <Input
                      autoFocus={index === 0 && !exercise.name}
                      aria-label={t("task.exerciseName", { rank })}
                      aria-invalid={isTried && isNameMissing(exercise)}
                      maxLength={100}
                      autoComplete="off"
                      placeholder={t(EXAMPLES[index] ?? "task.exercise")}
                      value={exercise.name}
                      onValueChange={(name) =>
                        onChange(withExercise(fields, index, { name }))
                      }
                    />
                  </div>
                  <WeightInput {...line} />
                  <RepsInput {...line} />
                  {isCircuit && (
                    <div className="flex">
                      <MoveButtons
                        name={name}
                        index={index}
                        count={exercises.length}
                        onMove={(to) => onChange(withMoved(fields, index, to))}
                      />
                      <RemoveButton
                        aria-label={t("meal.removeItem", { name })}
                        disabled={exercises.length <= LEAST_EXERCISES}
                        onRemove={() =>
                          onChange(withoutExercise(fields, index))
                        }
                      />
                    </div>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
        {isCircuit && (
          <Button
            data-add=""
            variant="outline"
            disabled={exercises.length >= MOST_EXERCISES}
            // The last one that it adds would take the focus away.
            focusableWhenDisabled
            onClick={() => onChange(withOneMore(fields))}
            className="justify-self-start"
          >
            <PlusIcon />
            {t("task.addExercise")}
          </Button>
        )}
        {isTried && exercises.some(isNameMissing) && (
          <ErrorText role="alert">{t("errors.exercises_missing")}</ErrorText>
        )}
      </div>
      <div className="grid grid-cols-2 items-end gap-4 md:grid-cols-[164px_minmax(0,200px)]">
        <CountField
          label={t(isCircuit ? "task.rounds" : "task.sets")}
          fields={fields}
          onChange={onChange}
        />
        <Field
          label={t(isCircuit ? "task.restAfterRound" : "task.restAfterBoth")}
          isInvalid={isTried && restError(fields.rest) !== undefined}
        >
          <UnitInput
            unit={t("task.restUnit")}
            placeholder="0"
            inputMode="numeric"
            autoComplete="off"
            maxLength={12}
            value={fields.rest}
            onValueChange={(rest) => onChange({ ...fields, rest })}
            className="pr-11.5"
          />
        </Field>
      </div>
    </>
  )
}

/** On a phone, the name takes a whole row. */
const pairClassName =
  "grid grid-cols-2 items-center gap-2 max-md:[&_[data-slot=unit]]:right-2.75 md:grid-cols-[minmax(0,1fr)_116px_116px] md:gap-x-3 md:gap-y-0"
const circuitClassName =
  "grid grid-cols-[1fr_1fr_132px] items-center gap-2 max-md:[&_[data-slot=unit]]:right-2.75 md:grid-cols-[minmax(0,1fr)_100px_90px_132px] md:gap-x-3 md:gap-y-0"
