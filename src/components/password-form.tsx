import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import { askForNewPassword } from "@/api/emails"
import { changePassword } from "@/api/me"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { newPasswordError, passwordError } from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"
import { useUnsaved } from "@/lib/use-unsaved"

const EMPTY = { current_password: "", new_password: "" }

/** The field that each refusal of the API is about. */
const FIELDS: Record<string, keyof typeof EMPTY> = {
  wrong_password: "current_password",
  invalid_password: "new_password",
}

type PasswordFormProps = {
  /** Tells the browser which password it keeps, and where to send a link. */
  email?: string
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
}

export function PasswordForm({ email, onChange }: PasswordFormProps) {
  const { t } = useTranslation()
  const { register, handleSubmit, setError, reset, formState } = useForm({
    defaultValues: EMPTY,
  })
  const { errors, dirtyFields, isSubmitting } = formState

  // The browser may fill the current one by itself.
  useUnsaved(dirtyFields.new_password === true, onChange)

  async function save(fields: typeof EMPTY) {
    try {
      await changePassword(fields)
      reset()
      showToast(t("settings.passwordChanged"))
    } catch (error) {
      const message = errorKey(error)
      const field = error instanceof ApiError ? FIELDS[error.code] : undefined
      if (field) setError(field, { message }, { shouldFocus: true })
      else showErrorToast(t(message))
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="grid gap-5"
    >
      <input
        type="email"
        autoComplete="username"
        hidden
        readOnly
        value={email ?? ""}
      />
      <div className="grid items-start gap-4 md:grid-cols-2">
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
        <Field
          label={t("settings.newPassword")}
          hint={t("settings.newPasswordHint")}
          error={textOf(errors.new_password, t)}
        >
          <Input
            type="password"
            autoComplete="new-password"
            {...register("new_password", { validate: newPasswordError })}
          />
        </Field>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Button
          type="submit"
          variant="outline"
          isPending={isSubmitting}
          className="max-md:grow"
        >
          {t("settings.changePassword")}
        </Button>
        {email && <ForgottenPassword email={email} />}
      </div>
    </form>
  )
}

/** The link comes to the address of the account: there is nothing to type. */
function ForgottenPassword({ email }: { email: string }) {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)

  async function send() {
    setIsPending(true)
    try {
      await askForNewPassword(email)
      // The API does not say if a link left: there are only a few an hour.
      showToast(t("auth.sentAgain"))
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Button
      variant="link"
      size="sm"
      isPending={isPending}
      onClick={() => void send()}
    >
      {t("settings.forgotPassword")}
    </Button>
  )
}
