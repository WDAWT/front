import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { ApiError, api, dataOf } from "@/api/client"
import { openSession } from "@/api/session"
import { AccountTitle } from "@/components/account-text"
import { BackLink } from "@/components/back-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input, PasswordInput } from "@/components/ui/input"
import { showErrorToast } from "@/components/ui/toast"
import {
  emailError,
  newPasswordError,
  usernameError,
} from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"
import { currentLanguage } from "@/lib/i18n"

type Form = { username: string; email: string; password: string }

/** The field that each refusal of the API is about. */
const FIELDS: Record<string, keyof Form> = {
  username_taken: "username",
  invalid_username: "username",
  email_taken: "email",
  invalid_email: "email",
  invalid_password: "password",
}

/** Signing up also logs in: the layout then leaves this page. */
export function SignUpPage() {
  const { t } = useTranslation()
  const { search } = useLocation()
  const { register, handleSubmit, setError, formState } = useForm<Form>()
  const { errors, isSubmitting } = formState

  async function signUp(fields: Form) {
    // The link that confirms the address leaves at once.
    const body = { ...fields, language: currentLanguage() }
    try {
      openSession(await dataOf(api.POST("/api/v1/auth/register", { body })))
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
      onSubmit={(event) => void handleSubmit(signUp)(event)}
      className="grid gap-5"
    >
      <BackLink className="-mb-3.5" />
      <AccountTitle>{t("auth.signUpTitle")}</AccountTitle>
      <Field
        label={t("auth.username")}
        hint={t("auth.usernameHint")}
        error={textOf(errors.username, t)}
      >
        <Input
          size="lg"
          maxLength={30}
          autoComplete="nickname"
          {...register("username", { validate: usernameError })}
        />
      </Field>
      <Field
        label={t("auth.email")}
        hint={t("auth.emailHint")}
        error={textOf(errors.email, t)}
      >
        <Input
          type="email"
          size="lg"
          autoComplete="email"
          {...register("email", { validate: emailError })}
        />
      </Field>
      <Field
        label={t("auth.password")}
        hint={t("auth.passwordHint")}
        error={textOf(errors.password, t)}
      >
        <PasswordInput
          size="lg"
          autoComplete="new-password"
          {...register("password", { validate: newPasswordError })}
        />
      </Field>
      <Button type="submit" size="lg" isPending={isSubmitting}>
        {t("auth.signUp")}
      </Button>
      <p className="flex items-center justify-center pt-1 text-muted-foreground">
        {t("auth.haveAccount")}
        <Link
          to={{ pathname: "/login", search }}
          className={buttonVariants({ variant: "link", size: "sm" })}
        >
          {t("nav.logIn")}
        </Link>
      </p>
    </form>
  )
}
