import { useTranslation } from "react-i18next"

import {
  ColumnNames,
  CountField,
  ExerciseName,
  RepsInput,
  RestInput,
  WeightInput,
  type TaskFieldsProps,
} from "@/components/task-fields"
import { Field } from "@/components/ui/field"
import { isNameMissing } from "@/lib/task-form"
import { cn } from "@/lib/utils"

/** One exercise and its sets: each one has its weight, its number of times and its rest. */
export function TaskSets(props: TaskFieldsProps) {
  const { t } = useTranslation()
  const { fields, onChange, isTried } = props
  const [exercise] = fields.exercises
  const isTopSet = fields.method === "top_set"

  return (
    <>
      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_164px]">
        <Field
          label={t("task.exercise")}
          error={
            isTried && isNameMissing(exercise)
              ? t("errors.exercise_missing")
              : undefined
          }
        >
          <ExerciseName
            {...props}
            exercise={0}
            // For a new one.
            autoFocus={!exercise.name}
            placeholder={t("task.exerciseExample")}
          />
        </Field>
        <CountField
          label={t(isTopSet ? "task.backOffSets" : "task.sets")}
          fields={fields}
          onChange={onChange}
        />
      </div>
      <div className="grid min-w-0 gap-2.5">
        <ColumnNames className={rowClassName}>
          <span />
          <span>{t("task.weight")}</span>
          <span>{t("task.reps")}</span>
          <span>{t("task.rest")}</span>
        </ColumnNames>
        <ul className="grid gap-2.5">
          {exercise.sets.map((_, set) => {
            const isTop = isTopSet && set === 0
            const name = isTop
              ? t("task.topSet")
              : isTopSet
                ? t("task.backOff", { rank: set })
                : t("task.setRank", { rank: set + 1 })
            const line = { ...props, exercise: 0, set, name }
            return (
              <li
                key={set}
                className={cn(
                  rowClassName,
                  isTop &&
                    "-mx-3 rounded-card bg-accent px-3 py-2.5 text-accent-foreground"
                )}
              >
                <span className="font-semibold max-md:text-sm">{name}</span>
                <WeightInput {...line} />
                <RepsInput {...line} />
                <RestInput {...line} />
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}

const rowClassName =
  "grid grid-cols-[78px_repeat(3,minmax(0,1fr))] max-[360px]:grid-cols-[52px_minmax(0,1.15fr)_repeat(2,minmax(0,1fr))] items-center gap-x-2 max-md:[&_[data-slot=unit]]:right-2.75 md:grid-cols-[88px_repeat(3,minmax(0,1fr))] md:gap-x-3"
