import { useEffect, useRef, useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { ApiError, isOutdated } from "@/api/client"
import { refreshMyCard } from "@/api/me"
import { refreshMyMeals } from "@/api/my-meals"
import {
  addSupplement,
  editSupplement,
  refreshMySupplements,
  removePhoto,
  sendPhoto,
  type MySupplement,
} from "@/api/my-supplements"
import { DoseFields } from "@/components/dose-fields"
import { PhotoField } from "@/components/photo-field"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey, textOf, type ErrorKey } from "@/lib/errors"
import { onMyPage, sheetLink } from "@/lib/opened"
import {
  changesOf,
  fieldsOf,
  nameError,
  purchaseUrlError,
  supplementOf,
  type SupplementFields,
} from "@/lib/supplement-form"
import { useUnsaved } from "@/lib/use-unsaved"

/** The field that each refusal of the API is about. */
const FIELDS: Record<string, keyof SupplementFields> = {
  invalid_dose: "dose_amount",
  dose_unit_in_use: "dose_unit",
  invalid_purchase_url: "purchase_url",
}

type SupplementFormProps = {
  /** The one to edit, or nothing to add one. */
  supplement?: MySupplement
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
}

/** The inside of a dialog. */
export function SupplementForm({
  supplement: current,
  onChange,
  onClose,
}: SupplementFormProps) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  // As it was when the form opened: only what is typed counts as a change.
  const [supplement] = useState(current)
  const form = useForm({
    defaultValues: fieldsOf(supplement, i18n.language),
  })
  const { register, handleSubmit, setError, formState } = form
  const { errors, isDirty, isSubmitting } = formState

  /** A new one, `null` to remove the one there was, or nothing when it stays as it is. */
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>()
  const [photoError, setPhotoError] = useState<ErrorKey>()
  const photoUrl = photo?.url
  useEffect(() => {
    if (photoUrl) return () => URL.revokeObjectURL(photoUrl)
  }, [photoUrl])

  useUnsaved(isDirty || photo !== undefined, onChange)

  // Someone may leave while it is being saved: the page they went to must stay.
  const isShown = useRef(false)
  useEffect(() => {
    isShown.current = true
    return () => {
      isShown.current = false
    }
  }, [])

  async function save(fields: SupplementFields) {
    try {
      const id =
        supplement?.id ?? (await addSupplement(supplementOf(fields))).id
      if (supplement) {
        const changes = changesOf(supplement, fields)
        if (Object.keys(changes).length > 0) await editSupplement(id, changes)
        if (photo === null) await removePhoto(id)
      }
      // Without its photo, the rest is saved all the same.
      const isPhotoLost =
        !!photo &&
        (await sendPhoto(id, photo.file).then(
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
      else offerPurchase(id)
      if (isShown.current) {
        onChange(false)
        onClose()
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

  /** From any page: the toast stays when the member goes on. */
  function offerPurchase(id: string) {
    showToast(t("supplement.added"), {
      label: t("stock.addPurchase"),
      onClick: () => {
        const { pathname } = window.location
        const { to, ...options } = onMyPage(
          sheetLink(id, "stock"),
          "/me",
          pathname
        )
        void navigate(to, options)
      },
    })
  }

  // There is a stock from the first purchase on.
  const isUnitLocked =
    supplement !== undefined && supplement.estimated_stock !== null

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
          <PhotoField
            url={photo === undefined ? supplement?.image_url : photo?.url}
            error={photoError && t(photoError)}
            onChoose={(file) => {
              setPhoto({ file, url: URL.createObjectURL(file) })
              setPhotoError(undefined)
            }}
            onRemove={() => setPhoto(supplement?.image_url ? null : undefined)}
            onUnreadable={() => {
              if (!photo) return
              setPhoto(undefined)
              setPhotoError("errors.invalid_image")
            }}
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
          isUnitLocked={isUnitLocked}
          hint={
            supplement &&
            (isUnitLocked
              ? `${t("form.newDose")} ${t("form.unitLocked")}`
              : t("form.newDose"))
          }
        />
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
