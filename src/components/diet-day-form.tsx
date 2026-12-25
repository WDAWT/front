import { PlusIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import { refreshMyCard } from "@/api/me"
import { refreshLatestDietDays, type DietDay, type Meal } from "@/api/members"
import { addDietDay, editDietDay, refreshMyDietDays } from "@/api/my-diet-days"
import { refreshMyMeals } from "@/api/my-meals"
import { Line, Lines, RemoveButton } from "@/components/form-lines"
import { FormTotal } from "@/components/form-total"
import { LargeHoursRack } from "@/components/hours-rack"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { ErrorText, Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import {
  deletedMeals,
  dietDayFieldsOf,
  dietDayOf,
  dietDayProblem,
  dietDayTotals,
  isRepeated,
  nextLine,
  repeatedProblem,
  type DietDayFields,
} from "@/lib/diet-day-form"
import { errorKey, textOf } from "@/lib/errors"
import { energyText, hasEnergy } from "@/lib/nutrition"
import { dayLink, useOpenOnMyPage } from "@/lib/opened"
import { nameError } from "@/lib/supplement-form"
import { copyName } from "@/lib/text"
import { timeText } from "@/lib/times"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

/** What the API refuses about the meals. */
const MEALS_CODES = ["empty_day", "repeated_meal"]

type DietDayFormProps = {
  /** The one to edit or to copy, or nothing to create one. */
  day?: DietDay
  /** Creates another one, with the same meals. */
  isCopy?: boolean
  /** Those of the member: at least one. */
  meals: Meal[]
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
}

/** The inside of a dialog. */
export function DietDayForm({
  day: current,
  isCopy = false,
  meals,
  onChange,
  onClose,
}: DietDayFormProps) {
  const { t, i18n } = useTranslation()
  const open = useOpenOnMyPage()
  // As it was when the form opened: only what is typed counts as a change.
  const [day] = useState(current)
  const edited = isCopy ? undefined : day
  const {
    register,
    control,
    getValues,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting, isSubmitted },
  } = useForm<DietDayFields>({
    defaultValues: {
      ...dietDayFieldsOf(day),
      ...(day && isCopy && { name: copyName(day.name, t) }),
    },
  })
  const { fields, append, remove } = useFieldArray({ control, name: "meals" })
  const typed = useWatch({ control, name: "meals" })
  // What is typed is one step late when a line has just been added.
  const lines = fields.map((field, index) => typed[index] ?? field)
  useUnsaved(isDirty, onChange)
  const isShown = useIsShown()

  // A meal deleted elsewhere has left its days: this one too.
  useEffect(() => {
    const deleted = deletedMeals(getValues("meals"), meals)
    if (deleted.length > 0) remove(deleted)
  }, [meals, getValues, remove])

  async function save(fields: DietDayFields) {
    if (dietDayProblem(fields.meals)) return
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
        onClose()
      }
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : ""
      if (MEALS_CODES.includes(code)) {
        setError("root", { message })
      } else {
        showErrorToast(t(message))
        // The day, or one of the meals.
        if (isOutdated(error) || code === "invalid_input") {
          await refreshMyMeals()
        }
      }
    }
  }

  const problem = isSubmitted ? dietDayProblem(lines) : repeatedProblem(lines)
  const mealsError = problem ? t(problem) : textOf(errors.root, t)
  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader>
        {t(edited ? "day.editTitle" : "day.addTitle")}
      </DialogHeader>
      <DialogBody>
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
            times={lines.map(({ time }) => time).filter(Boolean)}
          />
        </div>
        <fieldset className="grid min-w-0 justify-items-start gap-2.5">
          <legend className="mb-2.5 text-sm font-semibold">
            {t("day.meals")}
          </legend>
          {fields.length > 0 && (
            <Lines>
              {fields.map(({ id }, index) => {
                const line = lines[index]
                const meal = meals.find(({ id }) => id === line.mealId)
                const name = meal?.name ?? ""
                const isWrong = isRepeated(lines, index)
                return (
                  <Line
                    key={id}
                    className="grid-cols-[128px_minmax(0,1fr)_44px] md:grid-cols-[128px_minmax(0,1fr)_76px_44px] md:pl-2"
                  >
                    <Input
                      type="time"
                      aria-label={t("day.timeOf", { name })}
                      aria-invalid={isWrong || (isSubmitted && !line.time)}
                      {...register(`meals.${index}.time`)}
                    />
                    <div className="max-md:col-span-full max-md:row-start-2 max-md:mr-2.5">
                      <Select
                        aria-label={t("day.mealAt", {
                          time: line.time && timeText(line.time, i18n.language),
                        })}
                        aria-invalid={isWrong}
                        {...register(`meals.${index}.mealId`)}
                      >
                        {meals.map(({ id, name }) => (
                          <option key={id} value={id}>
                            {name}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <span className="text-right whitespace-nowrap text-muted-foreground tabular-nums">
                      {meal &&
                        hasEnergy(meal.totals) &&
                        energyText(meal.totals.energy_kcal, i18n)}
                    </span>
                    <RemoveButton
                      aria-label={t("meal.removeItem", { name })}
                      onRemove={() => remove(index)}
                    />
                  </Line>
                )
              })}
            </Lines>
          )}
          <Button
            data-add=""
            variant="outline"
            onClick={() =>
              append(nextLine(lines, meals), {
                focusName: `meals.${fields.length}.time`,
              })
            }
          >
            <PlusIcon />
            {t("day.addMeal")}
          </Button>
          {mealsError && <ErrorText role="alert">{mealsError}</ErrorText>}
        </fieldset>
        <Field label={t("day.notes")} isOptional>
          <Textarea
            maxLength={2000}
            rows={2}
            placeholder={t("day.notesExample")}
            {...register("description")}
          />
        </Field>
      </DialogBody>
      <FormTotal totals={dietDayTotals(lines, meals)} />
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
