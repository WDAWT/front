import { useId, type ReactNode } from "react"
import type { UseFormRegisterReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ErrorText } from "@/components/ui/field"
import { UnitInput } from "@/components/ui/input"
import { Segment, Segments } from "@/components/ui/segments"
import { Toggle } from "@/components/ui/toggle"
import { AREAS, hasArea, toggleArea } from "@/lib/health-form"
import { cn } from "@/lib/utils"

type Labels = { "aria-labelledby": string; "aria-describedby": string }

type HealthQuestionProps = {
  name: string
  /** What 0 and 10 mean, or which night it is about. */
  hint?: string
  /** What answers it, on the right or, on a phone, below. */
  children: (labels: Labels) => ReactNode
}

/** A line of the form of a health entry. */
export function HealthQuestion({ name, hint, children }: HealthQuestionProps) {
  const id = useId()

  return (
    <div className="grid items-center gap-2.25 border-t py-3.5 md:grid-cols-[minmax(0,1fr)_auto] md:gap-x-6 md:gap-y-3">
      <div className="grid min-w-0 grid-cols-[auto_1fr] items-baseline gap-x-3 leading-[1.4] md:grid-cols-1">
        <b id={`${id}-name`} className="font-semibold">
          {name}
        </b>
        <span
          id={`${id}-hint`}
          className="text-hint text-muted-foreground max-md:text-right"
        >
          {hint}
        </span>
      </div>
      {children({
        "aria-labelledby": `${id}-name`,
        "aria-describedby": `${id}-hint`,
      })}
    </div>
  )
}

type WeightFieldProps = Labels &
  UseFormRegisterReturn & {
    readOnly: boolean
    error?: string
  }

/** In kilos, with the comma or the point. */
export function WeightField({
  error,
  "aria-describedby": hintId,
  ...field
}: WeightFieldProps) {
  const { t } = useTranslation()
  const errorId = useId()

  return (
    <>
      <div className="md:w-27.5">
        <UnitInput
          unit={t("task.weightUnit")}
          className="pr-9.5 tabular-nums"
          inputMode="decimal"
          autoComplete="off"
          aria-invalid={error !== undefined}
          aria-describedby={cn(hintId, error && errorId)}
          {...field}
        />
      </div>
      {error && (
        <ErrorText id={errorId} className="col-span-full">
          {error}
        </ErrorText>
      )}
    </>
  )
}

type SleepTimeProps = Labels & {
  /** What each field needs from the form. */
  hours: UseFormRegisterReturn
  minutes: UseFormRegisterReturn
  readOnly: boolean
  error?: string
}

export function SleepTime({
  hours,
  minutes,
  readOnly,
  error,
  ...labels
}: SleepTimeProps) {
  const { t } = useTranslation()
  const errorId = useId()
  const field = {
    inputMode: "numeric",
    autoComplete: "off",
    maxLength: 2,
    readOnly,
    "aria-invalid": error !== undefined,
    "aria-describedby": error && errorId,
  } as const

  return (
    <>
      <div role="group" className="flex gap-2 max-md:*:flex-1" {...labels}>
        <div className="md:w-21.5">
          <UnitInput
            aria-label={t("health.hoursField")}
            unit={t("health.hoursUnit")}
            className="pr-7.5 tabular-nums"
            {...field}
            {...hours}
          />
        </div>
        <div className="md:w-25">
          <UnitInput
            aria-label={t("health.minutesField")}
            unit={t("health.minutesUnit")}
            className="pr-11.5 tabular-nums"
            {...field}
            {...minutes}
          />
        </div>
      </div>
      {error && (
        <ErrorText id={errorId} className="col-span-full">
          {error}
        </ErrorText>
      )}
    </>
  )
}

type YesOrNoProps = Labels & {
  /** `null` is no answer. */
  value: boolean | null
  onChange: (value: boolean | null) => void
  readOnly: boolean
}

/** Like a score, the one that is chosen can be taken back. */
export function YesOrNo({
  value,
  onChange,
  readOnly,
  ...labels
}: YesOrNoProps) {
  const { t } = useTranslation()
  const chosen = value === null ? null : value ? "yes" : "no"

  return (
    <Segments
      value={chosen}
      onValueChange={(next) => onChange(next === "yes")}
      readOnly={readOnly}
      className="max-md:grid max-md:grid-cols-2"
      {...labels}
    >
      {(["no", "yes"] as const).map((answer) => (
        <Segment
          key={answer}
          value={answer}
          onClick={() => answer === chosen && !readOnly && onChange(null)}
        >
          {t(`health.${answer}`)}
        </Segment>
      ))}
    </Segments>
  )
}

type AreasProps = {
  /** What was typed. */
  text: string
  onChange: (text: string) => void
  disabled: boolean
}

/** The common areas: each one adds its name to the text, or removes it. */
export function Areas({ text, onChange, disabled }: AreasProps) {
  const { t } = useTranslation()

  return (
    <div
      role="group"
      aria-label={t("health.areas")}
      className="flex flex-wrap gap-2"
    >
      {AREAS.map((area) => {
        const name = t(`health.${area}`)
        return (
          <Toggle
            key={area}
            variant="chip"
            pressed={hasArea(text, name)}
            onPressedChange={() => onChange(toggleArea(text, name))}
            disabled={disabled}
          >
            {name}
          </Toggle>
        )
      })}
    </div>
  )
}
