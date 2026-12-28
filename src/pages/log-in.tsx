import { CheckIcon } from "lucide-react"
import { useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { ApiError, api, dataOf } from "@/api/client"
import { openSession } from "@/api/session"
import { AccountTitle } from "@/components/account-text"
import { BackLink } from "@/components/back-link"
import { Button, buttonVariants } from "@/components/ui/button"
import { ErrorText, Field } from "@/components/ui/field"
import { Input, PasswordInput } from "@/components/ui/input"
import { showErrorToast } from "@/components/ui/toast"
import { emailError, passwordError } from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"
import { cn } from "@/lib/utils"

type Form = { email: string; password: string }

/** Logging in is enough: the layout then leaves this page. */
export function LogInPage() {
  const { t } = useTranslation()
  const { search, state } = useLocation()
  const { register, control, handleSubmit, setError, formState } =
    useForm<Form>()
  const { errors, isSubmitting } = formState
  const email = useWatch({ control, name: "email" })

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
      <BackLink className="-mb-3.5" />
      <AccountTitle isNext={!!state?.hasNewPassword}>
        {t("auth.logInTitle")}
      </AccountTitle>
      {state?.hasExpired && (
        <p role="status" className="text-muted-foreground">
          {t("auth.sessionExpired")}
        </p>
      )}
      {state?.hasNewPassword && (
        <p
          role="status"
          className="flex items-center gap-2.5 rounded-card bg-accent px-3.5 py-3 font-medium text-accent-foreground"
        >
          <CheckIcon className="shrink-0" />
          {t("auth.passwordChanged")}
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
      <Link
        to={{ pathname: "/forgotten-password", search }}
        state={{ email }}
        className={cn(
          buttonVariants({ variant: "link", size: "sm" }),
          "-mt-1 -mb-2.5 -ml-2.5 justify-self-start"
        )}
      >
        {t("auth.forgotPassword")}
      </Link>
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
