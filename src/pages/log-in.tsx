import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { ApiError, api, dataOf } from "@/api/client"
import { openSession } from "@/api/session"
import { Button, buttonVariants } from "@/components/ui/button"
import { ErrorText, Field } from "@/components/ui/field"
import { Input, PasswordInput } from "@/components/ui/input"
import { showErrorToast } from "@/components/ui/toast"
import { emailError, passwordError } from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"

type Form = { email: string; password: string }

/** Logging in is enough: the layout then leaves this page. */
export function LogInPage() {
  const { t } = useTranslation()
  const { search, state } = useLocation()
  const { register, handleSubmit, setError, formState } = useForm<Form>()
  const { errors, isSubmitting } = formState

  async function logIn(body: Form) {
    try {
      openSession(await dataOf(api.POST("/api/v1/auth/login", { body })))
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : undefined
      if (code === "wrong_credentials") setError("root", { message })
      else if (code === "invalid_email") setError("email", { message })
      else showErrorToast(t(message))
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(logIn)(event)}
      className="grid gap-5"
    >
      <h1 className="text-3xl leading-[1.3] font-bold">
        {t("auth.logInTitle")}
      </h1>
      {state?.hasExpired && (
        <p role="status" className="text-muted-foreground">
          {t("auth.sessionExpired")}
        </p>
      )}
      <Field label={t("auth.email")} error={textOf(errors.email, t)}>
        <Input
          type="email"
          size="lg"
          autoComplete="email"
          {...register("email", { validate: emailError })}
        />
      </Field>
      <Field label={t("auth.password")} error={textOf(errors.password, t)}>
        <PasswordInput
          size="lg"
          autoComplete="current-password"
          {...register("password", { validate: passwordError })}
        />
      </Field>
      {errors.root && (
        <ErrorText role="alert">{textOf(errors.root, t)}</ErrorText>
      )}
      <Button type="submit" size="lg" isPending={isSubmitting}>
        {t("auth.logIn")}
      </Button>
      <div className="grid justify-items-center gap-1 pt-1 text-center">
        <p className="flex items-center text-muted-foreground">
          {t("auth.noAccount")}
          <Link
            to={{ pathname: "/register", search }}
            className={buttonVariants({ variant: "link", size: "sm" })}
          >
            {t("nav.signUp")}
          </Link>
        </p>
        <Link
          to="/"
          className={buttonVariants({ variant: "link-quiet", size: "sm" })}
        >
          {t("auth.visit")}
        </Link>
      </div>
    </form>
  )
}
