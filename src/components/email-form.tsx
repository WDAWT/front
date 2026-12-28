import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import { correctEmail } from "@/api/emails"
import { refreshMe } from "@/api/me"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { emailError, passwordError } from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

type Form = { email: string; current_password: string }

/** The field that each refusal of the API is about. */
const FIELDS: Record<string, keyof Form> = {
  invalid_email: "email",
  email_taken: "email",
  wrong_password: "current_password",
}

type EmailFormProps = {
  /** The one that is not confirmed. */
  email: string
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onClose: () => void
  onSaved: () => void
}

/** The inside of a dialog. */
export function EmailForm({
  email: current,
  onChange,
  onClose,
  onSaved,
}: EmailFormProps) {
  const { t } = useTranslation()
  // As it was when the form opened: it changes once it is saved.
  const [email] = useState(current)
  const { register, handleSubmit, setError, formState } = useForm<Form>({
    defaultValues: { email, current_password: "" },
  })
  const { errors, dirtyFields, isSubmitting } = formState
  const isShown = useIsShown()

  // The browser may fill the password by itself.
  useUnsaved(dirtyFields.email === true, onChange)

  function leave() {
    if (!isShown.current) return
    onChange(false)
    onSaved()
  }

  async function save(fields: Form) {
    try {
      const { email, isLinkSent } = await correctEmail(fields)
      showToast(isLinkSent ? t("email.linkSent", { email }) : t("common.saved"))
      leave()
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : ""
      const field = FIELDS[code]
      if (field) setError(field, { message }, { shouldFocus: true })
      else showErrorToast(t(message))
      // Confirmed on another device: there is nothing left to correct.
      if (code === "email_verified") {
        await refreshMe()
        leave()
      }
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader hint={t("email.fixHint")}>
        {t("email.fixTitle")}
      </DialogHeader>
      <DialogBody>
        <Field label={t("email.new")} error={textOf(errors.email, t)}>
          <Input
            type="email"
            autoComplete="email"
            {...register("email", { validate: emailError })}
          />
        </Field>
        <Field
          label={t("settings.currentPassword")}
          error={textOf(errors.current_password, t)}
        >
          <Input
            type="password"
            autoComplete="current-password"
            {...register("current_password", { validate: passwordError })}
          />
        </Field>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" isPending={isSubmitting}>
          {t("common.save")}
        </Button>
      </DialogFooter>
    </form>
  )
}
