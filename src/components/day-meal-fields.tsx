import { PlusIcon } from "lucide-react"
import { useEffect } from "react"
import { useFieldArray, useWatch, type UseFormReturn } from "react-hook-form"
import { useTranslation } from "react-i18next"

import type { Meal } from "@/api/members"
import { Line, Lines, RemoveButton } from "@/components/form-lines"
import { Button } from "@/components/ui/button"
import { ErrorText } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import {
  deletedMeals,
  isRepeated,
  mealsProblem,
  nextLine,
  repeatedProblem,
  type DietDayFields,
} from "@/lib/diet-day-form"
import { textOf } from "@/lib/errors"
import { energyIfAny } from "@/lib/nutrition"
import { timeText } from "@/lib/times"

type DayMealFieldsProps = {
  form: UseFormReturn<DietDayFields>
  /** Those of the member. */
  meals: Meal[]
  /** Someone tried to save: what is missing is said. */
  isTried: boolean
}

/** The meals of a day, each with its time. */
export function DayMealFields({ form, meals, isTried }: DayMealFieldsProps) {
  const { t, i18n } = useTranslation()
  const { register, control, getValues, formState } = form
  const { fields, append, remove } = useFieldArray({ control, name: "meals" })
  const typed = useWatch({ control, name: "meals" })
  // What is typed is one step late when a line has just been added.
  const lines = fields.map((field, index) => typed[index] ?? field)

  // A meal deleted elsewhere has left its days: this one too.
  useEffect(() => {
    const deleted = deletedMeals(getValues("meals"), meals)
    if (deleted.length > 0) remove(deleted)
  }, [meals, getValues, remove])

  const problem = isTried ? mealsProblem(lines) : repeatedProblem(lines)
  const error = problem ? t(problem) : textOf(formState.errors.root?.meals, t)
  return (
    <fieldset className="grid min-w-0 justify-items-start gap-2.5">
      <legend className="mb-2.5 text-sm font-semibold">{t("day.meals")}</legend>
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
                  aria-invalid={isWrong || (isTried && !line.time)}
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
                  {meal && energyIfAny(meal.totals, i18n)}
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
      {meals.length > 0 ? (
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
      ) : (
        <p className="text-hint text-muted-foreground">{t("day.noMealYet")}</p>
      )}
      {error && <ErrorText role="alert">{error}</ErrorText>}
    </fieldset>
  )
}
