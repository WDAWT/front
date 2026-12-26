import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { Field } from "@/components/ui/field"
import { Input, UnitInput } from "@/components/ui/input"
import { NumberField } from "@/components/ui/number-field"
import {
  countLimits,
  countOf,
  repsError,
  restError,
  weightError,
  withCount,
  withSet,
  type SetFields,
  type TaskFields,
} from "@/lib/task-form"
import { isGroup } from "@/lib/task"
import { useReplaced } from "@/lib/use-replaced"
import { cn } from "@/lib/utils"

// The fields that all the methods share. What is wrong is only said once someone tried to save.

export type TaskFieldsProps = {
  fields: TaskFields
  onChange: (fields: TaskFields) => void
  isTried: boolean
}

type SetInputProps = TaskFieldsProps & {
  exercise: number
  set: number
  /** What the line is about, for its label. */
  name: string
}

/** How many sets, back-off sets or rounds. */
export function CountField({
  label,
  fields,
  onChange,
}: Omit<TaskFieldsProps, "isTried"> & { label: string }) {
  const { t } = useTranslation()
  const replace = useReplaced(fields, onChange)

  return (
    <Field label={label}>
      <NumberField
        value={countOf(fields)}
        onChange={(count, isTyped) => {
          if (isTyped) replace((before) => withCount(before, count))
          else onChange(withCount(fields, count))
        }}
        lessLabel={t("task.oneLess")}
        moreLabel={t("task.oneMore")}
        {...countLimits(fields.method)}
      />
    </Field>
  )
}

export function WeightInput(props: SetInputProps) {
  const { t } = useTranslation()
  const field = useSetField(props, "weight", weightError)

  return (
    <UnitInput
      unit={t("task.weightUnit")}
      aria-label={t("task.weightOf", { name: props.name })}
      // At bodyweight.
      placeholder="–"
      inputMode="decimal"
      {...field}
      className={cn(
        numberClassName,
        unitClassName,
        // On a phone, « 102,5 » needs the room of the unit. So does « 60 » on a small one.
        field.value.length > 4 &&
          "max-md:pr-2 max-md:[&+[data-slot=unit]]:hidden",
        "max-[375px]:pr-1.5 max-[375px]:pl-1.5 max-[375px]:[&+[data-slot=unit]]:hidden",
        // Like in the mockups: nothing is under it.
        isGroup(props.fields.method) && "normal-nums"
      )}
    />
  )
}

export function RepsInput(props: SetInputProps) {
  const { t } = useTranslation()
  const field = useSetField(props, "reps", repsError)

  return (
    <Input
      aria-label={t("task.repsOf", { name: props.name })}
      inputMode="numeric"
      {...field}
      className={numberClassName}
    />
  )
}

export function RestInput(props: SetInputProps) {
  const { t } = useTranslation()
  const field = useSetField(props, "rest", restError)

  return (
    <UnitInput
      unit={t("task.restUnit")}
      aria-label={t("task.restOf", { name: props.name })}
      placeholder="0"
      inputMode="numeric"
      {...field}
      className={cn(
        numberClassName,
        unitClassName,
        "max-[375px]:pr-4 max-[375px]:pl-1.5 max-[375px]:[&+[data-slot=unit]]:right-1.5"
      )}
    />
  )
}

function useSetField(
  { fields, onChange, isTried, exercise, set }: SetInputProps,
  field: keyof SetFields,
  errorOf: (text: string) => string | undefined
) {
  const replace = useReplaced(fields, onChange)
  const value = fields.exercises[exercise].sets[set][field]
  return {
    value,
    onValueChange: (text: string) =>
      replace((before) => withSet(before, exercise, set, field, text)),
    "aria-invalid": isTried && errorOf(value) !== undefined,
    autoComplete: "off",
    maxLength: 12,
  }
}

/** The names of the columns. Each field also has its own label. */
export function ColumnNames({
  className,
  children,
}: {
  className: string
  children: ReactNode
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "text-sm text-muted-foreground *:not-first:pr-3.25 *:not-first:text-right",
        className
      )}
    >
      {children}
    </div>
  )
}

const numberClassName = "text-right tabular-nums max-md:pl-2"
/** Room for the unit. On a phone, it is closer to the edge. */
const unitClassName = "pr-8 md:pr-9"
