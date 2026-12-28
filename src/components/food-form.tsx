import { useEffect, useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import { addFood, editFood, refreshMyFoods, type Food } from "@/api/foods"
import { refreshMyMeals, useMyMeals } from "@/api/my-meals"
import { LeaveQuestion } from "@/components/leave-question"
import { NutritionFields } from "@/components/nutrition-fields"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input, UnitInput } from "@/components/ui/input"
import { Segment, Segments } from "@/components/ui/segments"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { unitOf } from "@/lib/dose"
import { errorKey, textOf, type ErrorKey } from "@/lib/errors"
import { mealsWithFood } from "@/lib/meal"
import { numberField } from "@/lib/numbers"
import { valuesAmount } from "@/lib/nutrition"
import {
  nutritionFieldsOf,
  nutritionOf,
  nutritionProblem,
  type NutritionFields as Values,
} from "@/lib/nutrition-form"
import type { SetBack } from "@/lib/opened"
import { nameError, parseAmount } from "@/lib/supplement-form"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type FoodFields = {
  name: string
  unit: Food["unit"]
  nutrition: Values
  /** What one piece weighs, if it can be counted. */
  pieceWeight: string
}

const UNITS = ["gram", "milliliter"] as const satisfies Food["unit"][]

/** It can stay empty. */
function pieceWeightError(value: string): ErrorKey | undefined {
  if (value.trim() && parseAmount(value) === undefined) {
    return "errors.invalid_weight"
  }
}

type FoodFormProps = {
  /** The one to edit, or nothing to create one. */
  food?: Food
  /** Already written, for a new one. */
  name?: string
  /** As a step of the form of a meal, which waits behind. */
  isInMeal?: boolean
  setBack: SetBack
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  /** Without saving. */
  onBack: () => void
  onSaved: (food: Food) => void
}

/** A step inside a dialog: what closes the dialog only leaves the step. */
export function FoodForm({
  food: current,
  name = "",
  isInMeal = false,
  setBack,
  onChange,
  onBack,
  onSaved,
}: FoodFormProps) {
  const { t, i18n } = useTranslation()
  // As it was when the form opened: only what is typed counts as a change.
  const [food] = useState(current)
  const { register, control, handleSubmit, setError, formState } =
    useForm<FoodFields>({
      defaultValues: {
        name: food?.name ?? name,
        unit: food?.unit ?? "gram",
        nutrition: nutritionFieldsOf(food?.nutrition, i18n.language),
        pieceWeight:
          food?.piece_weight == null
            ? ""
            : numberField(food.piece_weight, i18n.language),
      },
    })
  const { errors, isDirty, isSubmitting } = formState
  useUnsaved(isDirty, onChange)
  const isShown = useIsShown()

  const [isAsking, setIsAsking] = useState(false)
  function leave(reason?: string) {
    if (!isDirty) onBack()
    // A click beside what was typed is often a mistake.
    else if (reason !== "outside-press") setIsAsking(true)
  }
  useEffect(() => {
    setBack(leave)
    return () => setBack(undefined)
  })

  const unit = useWatch({ control, name: "unit" })
  const meals = useMyMeals({ subscribed: food !== undefined })
  const isUnitLocked =
    food !== undefined && mealsWithFood(meals.data ?? [], food.id).length > 0

  async function save(fields: FoodFields) {
    const body = {
      name: fields.name.trim(),
      unit: fields.unit,
      nutrition: nutritionOf(fields.nutrition)!,
      piece_weight: parseAmount(fields.pieceWeight) ?? null,
    }
    try {
      const saved = food ? await editFood(food.id, body) : await addFood(body)
      // The meals that hold it have other totals.
      await Promise.all([refreshMyFoods(), food && refreshMyMeals()])
      if (!isInMeal) showToast(t("common.saved"))
      if (isShown.current) {
        onChange(false)
        onSaved(saved)
      }
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : ""
      if (code === "invalid_nutrition" || code === "food_unit_in_use") {
        setError("nutrition", { message }, { shouldFocus: true })
      } else {
        showErrorToast(t(message))
        if (isOutdated(error)) {
          await Promise.all([refreshMyFoods(), refreshMyMeals()])
        }
      }
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader hint={t("food.hint")}>
        {t(food ? "food.editTitle" : "food.addTitle")}
      </DialogHeader>
      <DialogBody>
        <Field label={t("form.name")} error={textOf(errors.name, t)}>
          <Input
            autoFocus={!name}
            maxLength={100}
            autoComplete="off"
            placeholder={t("food.nameExample")}
            {...register("name", { validate: nameError })}
          />
        </Field>
        <div className="grid min-w-0 gap-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="text-sm font-semibold">
              {t("food.nutritionFor")}
            </span>
            <Controller
              control={control}
              name="unit"
              render={({ field }) => (
                <Segments
                  aria-label={t("food.values")}
                  value={field.value}
                  onValueChange={field.onChange}
                  disabled={isUnitLocked}
                >
                  {UNITS.map((unit) => (
                    <Segment key={unit} value={unit}>
                      {valuesAmount(unit, i18n)}
                    </Segment>
                  ))}
                </Segments>
              )}
            />
          </div>
          <Controller
            control={control}
            name="nutrition"
            rules={{
              validate: (values) =>
                nutritionProblem(values, { isFor100: true, isRequired: true })
                  ?.message,
            }}
            render={({ field, fieldState }) => (
              <NutritionFields
                ref={field.ref}
                unit={unit}
                isRequired
                isFocused={!!name}
                values={field.value}
                onChange={field.onChange}
                error={fieldState.error?.message}
                hint={
                  isUnitLocked
                    ? `${t("food.fiberHint")} ${t("form.unitLockedByMeals")}`
                    : t("food.fiberHint")
                }
              />
            )}
          />
        </div>
        <Field
          label={t("food.pieceWeight")}
          isOptional
          hint={t("food.pieceWeightHint")}
          error={textOf(errors.pieceWeight, t)}
        >
          <div className="w-32">
            <UnitInput
              unit={unitOf(undefined, unit, i18n)}
              inputMode="decimal"
              autoComplete="off"
              className="pr-8"
              {...register("pieceWeight", { validate: pieceWeightError })}
            />
          </div>
        </Field>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={() => leave()}>
          {t(isInMeal ? "food.backToMeal" : "common.cancel")}
        </Button>
        <Button type="submit" isPending={isSubmitting}>
          {t(isInMeal ? "food.addToMeal" : "common.save")}
        </Button>
      </DialogFooter>
      <LeaveQuestion
        question={
          isAsking
            ? { stay: () => setIsAsking(false), leave: onBack }
            : undefined
        }
      />
    </form>
  )
}
