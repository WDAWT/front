import { PlusIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import { useAutomaticImage, type DefaultImage } from "@/api/default-images"
import { refreshMyCard } from "@/api/me"
import type { Meal } from "@/api/members"
import { refreshMyMeals, useMyMeals } from "@/api/my-meals"
import {
  addSupplement,
  editSupplement,
  refreshMySupplements,
  removeImage,
  sendPhoto,
  type MySupplement,
} from "@/api/my-supplements"
import { DoseFields } from "@/components/dose-fields"
import { ImageField } from "@/components/image-field"
import { ImageGallery } from "@/components/image-gallery"
import { NutritionFields } from "@/components/nutrition-fields"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey, textOf, type ErrorKey } from "@/lib/errors"
import { mealsWithSupplement } from "@/lib/meal"
import { isWeighed, valuesAmount } from "@/lib/nutrition"
import { nutritionProblem } from "@/lib/nutrition-form"
import { sheetLink, useOpenOnPage, type SetBack } from "@/lib/opened"
import {
  changesOf,
  fieldsOf,
  nameError,
  purchaseUrlError,
  supplementOf,
  type SupplementFields,
} from "@/lib/supplement-form"
import { useDebounced } from "@/lib/use-debounced"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

/** The field that each refusal of the API is about. */
const FIELDS: Record<string, keyof SupplementFields> = {
  invalid_dose: "dose_amount",
  dose_unit_in_use: "dose_unit",
  invalid_nutrition: "nutrition",
  invalid_purchase_url: "purchase_url",
}

/** What is counted in the unit of a supplement, which cannot change any more. */
function unitLockOf(supplement: MySupplement, meals: Meal[]) {
  // There is a stock from the first purchase on.
  const hasPurchases = supplement.estimated_stock !== null
  const hasMeals = mealsWithSupplement(meals, supplement.id).length > 0
  if (hasPurchases && hasMeals) return "form.unitLockedByBoth"
  if (hasPurchases) return "form.unitLocked"
  return hasMeals ? "form.unitLockedByMeals" : undefined
}

/** What takes the place of the image. */
type NewImage =
  | { source: "photo"; file: File; url: string; id?: undefined }
  | { source: "chosen"; id: string; url: string }
  | { source: "automatic"; id?: undefined; url?: undefined }

/** While a name is typed, before asking for its image. */
const PAUSE = 200

type SupplementFormProps = {
  /** The one to edit, or nothing to add one. */
  supplement?: MySupplement
  /** The images of the site are a step above this one. */
  setBack: SetBack
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: () => void
}

/** The inside of a dialog. */
export function SupplementForm({
  supplement: current,
  setBack,
  onChange,
  onClose,
  onSaved,
}: SupplementFormProps) {
  const { t, i18n } = useTranslation()
  const open = useOpenOnPage()
  // As it was when the form opened: only what is typed counts as a change.
  const [supplement] = useState(current)
  const form = useForm({
    defaultValues: fieldsOf(supplement, i18n.language),
  })
  const { register, control, handleSubmit, setError, formState } = form
  const { errors, isDirty, isSubmitting } = formState

  /** Nothing when it stays as it is. */
  const [image, setImage] = useState<NewImage>()
  const [photoError, setPhotoError] = useState<ErrorKey>()
  const photoUrl = image?.source === "photo" ? image.url : undefined
  useEffect(() => {
    if (photoUrl) return () => URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  useUnsaved(isDirty || image !== undefined, onChange)

  const [name, unit] = useWatch({ control, name: ["name", "dose_unit"] })
  const source = image?.source ?? supplement?.image_source ?? "automatic"
  const automatic = useAutomaticImage(useDebounced(name.trim(), PAUSE), unit, {
    enabled: source === "automatic",
  })
  const ownUrl = image ? image.url : supplement?.image_url
  const imageUrl =
    source === "automatic" ? (automatic.data?.url ?? ownUrl) : ownUrl

  const [isChoosing, setIsChoosing] = useState(false)
  const imagesButton = useRef<HTMLButtonElement>(null)

  function changeImage(image: NewImage | undefined) {
    setImage(image)
    setPhotoError(undefined)
  }

  function backToForm(chosen?: DefaultImage) {
    flushSync(() => {
      setIsChoosing(false)
      if (!chosen) return
      const { id, url } = chosen
      const isSame = id === supplement?.default_image
      changeImage(isSame ? undefined : { source: "chosen", id, url })
    })
    imagesButton.current?.focus()
  }

  const isShown = useIsShown()

  async function save(fields: SupplementFields) {
    try {
      const choice =
        image?.source === "chosen" ? { default_image: image.id } : {}
      const id =
        supplement?.id ??
        (await addSupplement({ ...supplementOf(fields), ...choice })).id
      if (supplement) {
        const changes = { ...changesOf(supplement, fields), ...choice }
        if (Object.keys(changes).length > 0) await editSupplement(id, changes)
        if (image?.source === "automatic") await removeImage(id)
      }
      // Without its photo, the rest is saved all the same.
      const isPhotoLost =
        image?.source === "photo" &&
        (await sendPhoto(id, image.file).then(
          () => false,
          () => true
        ))
      // Its meals show it, and a profile counts it.
      await Promise.all([
        refreshMySupplements(),
        supplement ? refreshMyMeals() : refreshMyCard(),
      ])

      if (isPhotoLost) showErrorToast(t("supplement.photoFailed"))
      else if (supplement) showToast(t("common.saved"))
      else {
        showToast(t("supplement.added"), {
          label: t("stock.addPurchase"),
          onClick: () => open(sheetLink(id, "stock"), "/me"),
        })
      }
      if (isShown.current) {
        onChange(false)
        onSaved()
      }
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : ""
      if (FIELDS[code]) {
        setError(FIELDS[code], { message }, { shouldFocus: true })
      } else {
        showErrorToast(t(message))
        if (isOutdated(error)) await refreshMySupplements()
      }
    }
  }

  // Most supplements bring nothing: the five fields wait behind a button.
  const [hasNutrition, setHasNutrition] = useState(!!supplement?.nutrition)

  const meals = useMyMeals({ subscribed: supplement !== undefined })
  const unitLock = supplement && unitLockOf(supplement, meals.data ?? [])

  if (isChoosing) {
    return (
      <ImageGallery
        chosenId={image ? image.id : supplement?.default_image}
        setBack={setBack}
        onBack={() => backToForm()}
        onChoose={backToForm}
      />
    )
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader>
        {t(supplement ? "form.editTitle" : "form.addTitle")}
      </DialogHeader>
      <DialogBody>
        <div className="grid gap-4 md:grid-cols-[164px_minmax(0,1fr)] md:gap-5">
          <ImageField
            url={imageUrl}
            source={source}
            error={photoError && t(photoError)}
            onChoosePhoto={(file) =>
              changeImage({
                source: "photo",
                file,
                url: URL.createObjectURL(file),
              })
            }
            onOpenImages={() => {
              // They would stay in the place of this form, which is about to close.
              if (!isSubmitting) setIsChoosing(true)
            }}
            onRemove={() => {
              const isNew =
                !supplement || supplement.image_source === "automatic"
              changeImage(isNew ? undefined : { source: "automatic" })
            }}
            onUnreadable={() => {
              if (!photoUrl) return
              setImage(undefined)
              setPhotoError("errors.invalid_image")
            }}
            imagesRef={imagesButton}
          />
          <div className="grid min-w-0 content-start gap-4">
            <Field label={t("form.name")} error={textOf(errors.name, t)}>
              <Input
                maxLength={100}
                autoComplete="off"
                {...register("name", { validate: nameError })}
              />
            </Field>
            <Field label={t("form.strength")} isOptional>
              <Input
                maxLength={100}
                autoComplete="off"
                placeholder={t("form.strengthExample")}
                {...register("strength")}
              />
            </Field>
          </div>
        </div>
        <DoseFields
          form={form}
          isUnitLocked={unitLock !== undefined}
          hint={
            supplement &&
            (unitLock
              ? `${t("form.newDose")} ${t(unitLock)}`
              : t("form.newDose"))
          }
        />
        {hasNutrition ? (
          <fieldset className="grid min-w-0 gap-2.5">
            <legend className="mb-2.5 text-sm font-semibold">
              {t("nutrition.titleFor", { amount: valuesAmount(unit, i18n) })}{" "}
              <span className="font-normal text-muted-foreground">
                {t("common.optional")}
              </span>
            </legend>
            <Controller
              control={control}
              name="nutrition"
              rules={{
                validate: (values, { dose_unit }) =>
                  nutritionProblem(values, {
                    isFor100: isWeighed(dose_unit),
                    isRequired: false,
                  })?.message,
              }}
              render={({ field, fieldState }) => (
                <NutritionFields
                  ref={field.ref}
                  isFocused={!supplement?.nutrition}
                  unit={unit}
                  values={field.value}
                  onChange={field.onChange}
                  error={fieldState.error?.message}
                  hint={t("form.nutritionHint")}
                />
              )}
            />
          </fieldset>
        ) : (
          <div className="-my-1.5 -ml-2.5 flex flex-wrap items-center gap-x-2.5">
            <Button
              variant="link"
              size="sm"
              onClick={() => setHasNutrition(true)}
            >
              <PlusIcon className="size-3.75" />
              {t("form.addNutrition")}
            </Button>
            <p className="text-hint text-muted-foreground max-md:pl-2.5">
              {t("form.addNutritionHint")}
            </p>
          </div>
        )}
        <Field label={t("form.timing")} isOptional>
          <Input
            maxLength={200}
            autoComplete="off"
            placeholder={t("form.timingExample")}
            {...register("timing")}
          />
        </Field>
        <div className="grid items-start gap-4 md:grid-cols-2">
          <Field
            label={t("form.purchaseUrl")}
            isOptional
            error={textOf(errors.purchase_url, t)}
          >
            <Input
              type="url"
              autoComplete="off"
              placeholder="https://"
              {...register("purchase_url", { validate: purchaseUrlError })}
            />
          </Field>
          <Field label={t("form.affiliateCode")} isOptional>
            <Input
              maxLength={100}
              autoComplete="off"
              {...register("affiliate_code")}
            />
          </Field>
        </div>
        <Field label={t("form.description")} isOptional>
          <Textarea maxLength={2000} rows={3} {...register("description")} />
        </Field>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isSubmitting}>
          {t(supplement ? "common.save" : "form.submitAdd")}
        </Button>
      </DialogFooter>
    </form>
  )
}
