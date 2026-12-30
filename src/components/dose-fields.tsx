import { useId } from "react"
import { Controller, useWatch, type UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ErrorText, Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NumberField } from "@/components/ui/number-field"
import { Select } from "@/components/ui/select"
import { ToggleGroup } from "@/components/ui/toggle-group"
import { WeekRack } from "@/components/week-rack"
import { amountOf, doseFrequency } from "@/lib/dose"
import { textOf } from "@/lib/errors"
import {
  amountError,
  DOSE_UNITS,
  parseAmount,
  type SupplementFields,
} from "@/lib/supplement-form"
import {
  inWeekOrder,
  WEEKDAYS,
  weekdayLabel,
  weekdayName,
} from "@/lib/weekdays"

type DoseFieldsProps = {
  form: UseFormReturn<SupplementFields>
  /** Its purchases are counted in this unit. */
  isUnitLocked: boolean
  hint?: string
}

/** The dose, with the week rack and the words that follow what is typed. */
export function DoseFields({ form, isUnitLocked, hint }: DoseFieldsProps) {
  const { t, i18n } = useTranslation()
  const { register, control, formState } = form
  const { errors } = formState
  const [typed, unit, intakes_per_day, weekdays] = useWatch({
    control,
    name: ["dose_amount", "dose_unit", "intakes_per_day", "weekdays"],
  })
  const amount = parseAmount(typed)
  const daysId = useId()
  const errorId = useId()
  const error = errors.dose_amount ?? errors.dose_unit

  return (
    <div className="grid gap-4.5 rounded-panel bg-muted p-4 md:p-5">
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-[110px_minmax(0,1fr)_148px]">
        <Field label={t("form.amount")} isInvalid={!!errors.dose_amount}>
          <Input
            aria-describedby={errors.dose_amount && errorId}
            inputMode="decimal"
            autoComplete="off"
            {...register("dose_amount", { validate: amountError })}
          />
        </Field>
        <Field label={t("form.unit")} isInvalid={!!errors.dose_unit}>
          <Select
            aria-describedby={errors.dose_unit && errorId}
            disabled={isUnitLocked}
            {...register("dose_unit", { deps: ["nutrition"] })}
          >
            {DOSE_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {t(`units.${unit}`)}
              </option>
            ))}
          </Select>
        </Field>
        {error && (
          // Under the three fields of a computer, or under the first two of a phone.
          <ErrorText
            id={errorId}
            className="col-span-full -mt-1.75 md:order-last"
          >
            {textOf(error, t)}
          </ErrorText>
        )}
        <div className="col-span-full md:col-span-1">
          <Field label={t("form.timesADay")}>
            <Controller
              control={control}
              name="intakes_per_day"
              render={({ field }) => (
                <NumberField
                  value={field.value}
                  onChange={(value) => field.onChange(value)}
                  min={1}
                  max={100}
                  lessLabel={t("form.oneLess")}
                  moreLabel={t("form.oneMore")}
                />
              )}
            />
          </Field>
        </div>
      </div>
      <div className="grid gap-1.75">
        <span id={daysId} className="text-sm font-semibold">
          {t("form.weekdays")}
        </span>
        <Controller
          control={control}
          name="weekdays"
          render={({ field }) => (
            <ToggleGroup
              aria-labelledby={daysId}
              options={WEEKDAYS.map((value) => ({
                value,
                label: weekdayLabel(value, i18n.language),
                name: weekdayName(value, i18n.language, "long"),
              }))}
              value={field.value}
              onChange={(days) => field.onChange(inWeekOrder(days))}
              className="gap-1 md:gap-1.5"
            />
          )}
        />
      </div>
      <div className="flex items-center gap-3.5 md:gap-4.5">
        <WeekRack
          weekdays={weekdays}
          intakesPerDay={intakes_per_day}
          size="lg"
        />
        <p className="text-muted-foreground">
          <b className="block min-h-[1lh] font-strong text-foreground">
            {amount !== undefined && amountOf(amount, unit, i18n)}
          </b>
          {doseFrequency({ intakes_per_day, weekdays }, i18n)}
        </p>
      </div>
      {hint && <p className="text-hint text-muted-foreground">{hint}</p>}
    </div>
  )
}
