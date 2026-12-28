import { useEffect, useId, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import { refreshMyFoods, useMyFoods, type Food } from "@/api/foods"
import { refreshMyCard } from "@/api/me"
import type { Meal } from "@/api/members"
import { addMeal, editMeal, refreshMyMeals } from "@/api/my-meals"
import {
  refreshMySupplements,
  useMySupplements,
  type MySupplement,
} from "@/api/my-supplements"
import { FoodForm } from "@/components/food-form"
import { FoodSearch } from "@/components/food-search"
import { Line, LineName, Lines, RemoveButton } from "@/components/form-lines"
import { FormTotal } from "@/components/form-total"
import { LoadError } from "@/components/load-error"
import { SupplementMini } from "@/components/supplement-mini"
import { SupplementPicker } from "@/components/supplement-picker"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { ErrorText, Field } from "@/components/ui/field"
import { Input, UnitInput } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { unitOf } from "@/lib/dose"
import { errorKey, textOf } from "@/lib/errors"
import { foodName } from "@/lib/foods"
import {
  deletedFoods,
  deletedSupplements,
  FIRST_QUANTITY,
  foodLineValues,
  mealFieldsOf,
  mealOf,
  mealProblem,
  mealTotals,
  supplementLineValues,
  type MealFields,
} from "@/lib/meal-form"
import { numberField } from "@/lib/numbers"
import { energyText, gramsText, isWeighed, valuesAmount } from "@/lib/nutrition"
import { mealLink, useOpenOnPage, type SetBack } from "@/lib/opened"
import { amountError, nameError, parseAmount } from "@/lib/supplement-form"
import { copyName } from "@/lib/text"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

/** What the API refuses about what a meal holds. */
const CONTENT_CODES = ["empty_meal", "invalid_quantity"]

type MealFormProps = {
  /** The one to edit or to copy, or nothing to create one. */
  meal?: Meal
  /** Creates another one, with the same things. */
  isCopy?: boolean
  /** The form of a food is a step above this one. */
  setBack: SetBack
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: () => void
}

/** The inside of a dialog. */
export function MealForm({
  meal: current,
  isCopy = false,
  setBack,
  onChange,
  onClose,
  onSaved,
}: MealFormProps) {
  const { t, i18n } = useTranslation()
  const { language } = i18n
  const open = useOpenOnPage()
  // As it was when the form opened: only what is typed counts as a change.
  const [meal] = useState(current)
  const edited = isCopy ? undefined : meal
  const {
    register,
    control,
    getValues,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isDirty, isSubmitting, isSubmitted },
  } = useForm<MealFields>({
    defaultValues: {
      ...mealFieldsOf(meal, language),
      ...(meal && isCopy && { name: copyName(meal.name, t) }),
    },
  })
  const foods = useFieldArray({ control, name: "foods" })
  const supplements = useFieldArray({ control, name: "supplements" })
  const content = {
    foods: useWatch({ control, name: "foods" }),
    supplements: useWatch({ control, name: "supplements" }),
  }

  const searchId = useId()
  const search = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState("")
  const [isPicking, setIsPicking] = useState(false)
  const myFoods = useMyFoods()
  const mySupplements = useMySupplements()
  const others = (mySupplements.data ?? []).filter(
    ({ id }) =>
      !supplements.fields.some(({ supplement }) => supplement.id === id)
  )

  // What is deleted elsewhere has left its meals: this one too. An old list does not know what is new.
  const { remove: removeFoods } = foods
  const { remove: removeSupplements } = supplements
  useEffect(() => {
    if (!myFoods.isFetchedAfterMount) return
    const deleted = deletedFoods(getValues("foods"), myFoods.data)
    if (deleted.length > 0) removeFoods(deleted)
  }, [myFoods.data, myFoods.isFetchedAfterMount, getValues, removeFoods])
  useEffect(() => {
    if (!mySupplements.isFetchedAfterMount) return
    const deleted = deletedSupplements(
      getValues("supplements"),
      mySupplements.data
    )
    if (deleted.length > 0) removeSupplements(deleted)
  }, [
    mySupplements.data,
    mySupplements.isFetchedAfterMount,
    getValues,
    removeSupplements,
  ])

  /** The name of the food to create, while its form takes the place of this one. */
  const [newFood, setNewFood] = useState<string>()
  const [isFoodChanged, setIsFoodChanged] = useState(false)
  useUnsaved(isDirty || isFoodChanged, onChange)
  const isShown = useIsShown()

  // The next thing to type is always the amount.
  function addFood(food: Food) {
    flushSync(() => {
      setNewFood(undefined)
      setQuery("")
      foods.append({ food, quantity: FIRST_QUANTITY }, { shouldFocus: false })
    })
    setFocus(`foods.${foods.fields.length}.quantity`, { shouldSelect: true })
  }

  function addSupplement(supplement: MySupplement) {
    const { id, name, image_url, dose_unit, nutrition } = supplement
    flushSync(() => {
      setIsPicking(false)
      supplements.append(
        {
          supplement: { id, name, image_url, dose_unit, nutrition },
          quantity: numberField(supplement.dose_amount, language),
        },
        { shouldFocus: false }
      )
    })
    setFocus(`supplements.${supplements.fields.length}.quantity`, {
      shouldSelect: true,
    })
  }

  function backToSearch() {
    flushSync(() => setNewFood(undefined))
    search.current?.focus()
  }

  async function save(fields: MealFields) {
    if (mealProblem(fields)) {
      search.current?.focus()
      return
    }
    try {
      if (edited) {
        if (isDirty) await editMeal(edited.id, mealOf(fields))
        await refreshMyMeals()
        showToast(t("common.saved"))
      } else {
        const { id } = await addMeal(mealOf(fields))
        await Promise.all([refreshMyMeals(), refreshMyCard()])
        showToast(t("meal.added"), {
          label: t("common.view"),
          onClick: () => open(mealLink(id), "/me/meals"),
        })
      }
      if (isShown.current) {
        onChange(false)
        onSaved()
      }
    } catch (error) {
      const code = error instanceof ApiError ? error.code : ""
      if (CONTENT_CODES.includes(code)) {
        setError("root", {
          message:
            code === "invalid_quantity"
              ? "errors.invalid_amount"
              : errorKey(error),
        })
      } else {
        showErrorToast(t(errorKey(error)))
        // The meal, or something that it holds.
        if (isOutdated(error) || code === "invalid_input") {
          await Promise.all([
            refreshMyMeals(),
            refreshMyFoods(),
            refreshMySupplements(),
          ])
        }
      }
    }
  }

  if (newFood !== undefined) {
    return (
      <FoodForm
        name={newFood}
        isInMeal
        setBack={setBack}
        onChange={setIsFoodChanged}
        onBack={backToSearch}
        onSaved={addFood}
      />
    )
  }

  const problem = isSubmitted ? mealProblem(content) : undefined
  const contentError = problem ? t(problem) : textOf(errors.root, t)
  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader>
        {t(edited ? "meal.editTitle" : "meal.addTitle")}
      </DialogHeader>
      <DialogBody>
        <Field label={t("form.name")} error={textOf(errors.name, t)}>
          <Input
            maxLength={100}
            autoComplete="off"
            placeholder={t("meal.nameExample")}
            {...register("name", { validate: nameError })}
          />
        </Field>
        <div className="grid min-w-0 gap-2.5">
          <label htmlFor={searchId} className="text-sm font-semibold">
            {t("meal.foods")}
          </label>
          <FoodSearch
            ref={search}
            id={searchId}
            query={query}
            onQueryChange={(query) => {
              setQuery(query)
              setIsPicking(false)
            }}
            chosenIds={foods.fields.map(({ food }) => food.id)}
            onChoose={addFood}
            onCreate={(name) => {
              // Its form would stay in the place of this one, which is about to close.
              if (!isSubmitting) setNewFood(name)
            }}
          />
          {foods.fields.length > 0 && (
            <Lines>
              {foods.fields.map(({ id, food }, index) => {
                const name = foodName(food, language)
                const values =
                  content.foods[index] && foodLineValues(content.foods[index])
                return (
                  <Line
                    key={id}
                    className="grid-cols-[minmax(0,1fr)_76px_44px] md:grid-cols-[minmax(0,1fr)_112px_76px_44px]"
                  >
                    <div className="col-span-2 min-w-0 md:col-span-1">
                      <LineName
                        text={t("meal.energyFor", {
                          energy: energyText(food.nutrition.energy_kcal, i18n),
                          amount: valuesAmount(food.unit, i18n),
                        })}
                      >
                        {name}
                      </LineName>
                    </div>
                    <div className="col-start-1 max-w-33 md:col-start-auto">
                      <UnitInput
                        unit={unitOf(undefined, food.unit, i18n)}
                        aria-label={t("meal.amountOf", { name })}
                        aria-invalid={!!errors.foods?.[index]?.quantity}
                        inputMode="decimal"
                        autoComplete="off"
                        className="pr-8 text-right tabular-nums"
                        {...register(`foods.${index}.quantity`, {
                          validate: amountError,
                        })}
                      />
                    </div>
                    <span className="col-span-2 pr-3 text-right whitespace-nowrap text-muted-foreground tabular-nums md:col-span-1 md:pr-0">
                      {values && energyText(values.energy_kcal, i18n)}
                    </span>
                    <RemoveButton
                      aria-label={t("meal.removeItem", { name })}
                      onRemove={() => foods.remove(index)}
                      className="max-md:col-start-3 max-md:row-start-1"
                    />
                  </Line>
                )
              })}
            </Lines>
          )}
        </div>
        <fieldset className="grid min-w-0 gap-2.5">
          <legend className="mb-2.5 text-sm font-semibold">
            {t("meal.supplements")}{" "}
            <span className="font-normal text-muted-foreground">
              {t("common.optional")}
            </span>
          </legend>
          {supplements.fields.length > 0 && (
            <Lines>
              {supplements.fields.map(({ id, supplement }, index) => {
                const { name, dose_unit: unit } = supplement
                const line = content.supplements[index]
                const values = line && supplementLineValues(line)
                return (
                  <Line
                    key={id}
                    className="grid-cols-[minmax(0,1fr)_44px] md:grid-cols-[minmax(0,1fr)_152px_44px]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <SupplementMini url={supplement.image_url} />
                      <LineName
                        text={
                          values &&
                          t("meal.supplementGives", {
                            energy: energyText(values.energy_kcal, i18n),
                            protein: gramsText(values.protein, i18n),
                          })
                        }
                      >
                        {name}
                      </LineName>
                    </div>
                    <div className="col-start-1 max-w-40 md:col-start-auto">
                      <UnitInput
                        unit={unitOf(
                          parseAmount(line?.quantity ?? "") ?? 0,
                          unit,
                          i18n
                        )}
                        aria-label={t("meal.amountOf", { name })}
                        aria-invalid={!!errors.supplements?.[index]?.quantity}
                        inputMode="decimal"
                        autoComplete="off"
                        className={
                          isWeighed(unit)
                            ? "pr-8 text-right tabular-nums"
                            : "pr-20.5 text-right tabular-nums"
                        }
                        {...register(`supplements.${index}.quantity`, {
                          validate: amountError,
                        })}
                      />
                    </div>
                    <RemoveButton
                      aria-label={t("meal.removeItem", { name })}
                      onRemove={() => supplements.remove(index)}
                      className="max-md:col-start-2 max-md:row-start-1"
                    />
                  </Line>
                )
              })}
            </Lines>
          )}
          {mySupplements.error && (
            <LoadError
              error={mySupplements.error}
              onRetry={() => void mySupplements.refetch()}
            />
          )}
          {others.length > 0 && (
            <SupplementPicker
              supplements={others}
              isOpen={isPicking}
              onOpenChange={(isOpen) => {
                setIsPicking(isOpen)
                setQuery("")
              }}
              onChoose={addSupplement}
            />
          )}
          {contentError && <ErrorText role="alert">{contentError}</ErrorText>}
        </fieldset>
        <Field label={t("meal.notes")} isOptional>
          <Textarea
            maxLength={2000}
            rows={2}
            placeholder={t("meal.notesExample")}
            {...register("description")}
          />
        </Field>
      </DialogBody>
      <FormTotal totals={mealTotals(content)} />
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isSubmitting}>
          {t(edited ? "common.save" : "meal.submitAdd")}
        </Button>
      </DialogFooter>
    </form>
  )
}
