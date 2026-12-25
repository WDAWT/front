import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import { editMe, type Me } from "@/api/me"
import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { usernameError } from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"
import { useUnsaved } from "@/lib/use-unsaved"

const ABOUT_USERNAME = ["username_taken", "invalid_username"]

type IdentityFormProps = {
  me: Me
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
}

export function IdentityForm({ me, onChange }: IdentityFormProps) {
  const { t } = useTranslation()
  const { register, handleSubmit, setError, reset, formState } = useForm({
    defaultValues: { username: me.username },
  })
  const { errors, isDirty, isSubmitting } = formState

  useUnsaved(isDirty, onChange)

  async function save(fields: { username: string }) {
    try {
      const { username } = await editMe(fields)
      // The API removes the spaces around it.
      reset({ username })
      showToast(t("common.saved"))
    } catch (error) {
      const message = errorKey(error)
      if (error instanceof ApiError && ABOUT_USERNAME.includes(error.code)) {
        setError("username", { message }, { shouldFocus: true })
      } else {
        showErrorToast(t(message))
      }
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="grid gap-5"
    >
      <Field
        label={t("settings.username")}
        hint={t("settings.usernameHint")}
        error={textOf(errors.username, t)}
      >
        <Input
          maxLength={30}
          autoComplete="nickname"
          {...register("username", { validate: usernameError })}
        />
      </Field>
      <Field label={t("settings.email")} hint={t("settings.emailHint")}>
        <Input type="email" readOnly value={me.email} />
      </Field>
      <Button
        type="submit"
        isPending={isSubmitting}
        className="justify-self-start"
      >
        {t("common.save")}
      </Button>
    </form>
  )
}
