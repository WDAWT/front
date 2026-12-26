import { ClockIcon } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate } from "react-router"

import { ApiError } from "@/api/client"
import { resetPassword } from "@/api/emails"
import {
  AccountMark,
  AccountStep,
  AccountText,
  AccountTitle,
} from "@/components/account-text"
import { BackToLogIn } from "@/components/back-to-log-in"
import { Button, buttonVariants } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { PasswordInput } from "@/components/ui/input"
import { showErrorToast } from "@/components/ui/toast"
import { newPasswordError } from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"
import { tokenOf } from "@/lib/link-token"

type Form = { password: string }

/** What the link of a forgotten password opens. */
export function ResetPasswordPage() {
  const token = tokenOf(useLocation().hash)
  const [refused, setRefused] = useState<string>()

  if (!token || token === refused) return <LinkOver isNext={!!refused} />
  return <NewPassword key={token} token={token} onRefused={setRefused} />
}

type NewPasswordProps = {
  token: string
  /** The link does not work any more. */
  onRefused: (token: string) => void
}

function NewPassword({ token, onRefused }: NewPasswordProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { register, handleSubmit, setError, formState } = useForm<Form>()
  const { errors, isSubmitting } = formState

  async function save({ password }: Form) {
    try {
      await resetPassword(token, password)
      // In its place: the link has served.
      await navigate("/login", {
        replace: true,
        state: { hasNewPassword: true },
      })
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : undefined
      if (code === "invalid_link") onRefused(token)
      else if (code === "invalid_password") {
        setError("password", { message }, { shouldFocus: true })
      } else showErrorToast(t(message))
    }
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="grid gap-5"
    >
      <AccountTitle>{t("auth.resetTitle")}</AccountTitle>
      <AccountText>{t("auth.resetText")}</AccountText>
      <Field
        label={t("settings.newPassword")}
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
        {t("settings.changePassword")}
      </Button>
    </form>
  )
}

function LinkOver({ isNext }: { isNext: boolean }) {
  const { t } = useTranslation()

  return (
    <AccountStep>
      <AccountMark icon={ClockIcon} isOff />
      <AccountTitle isNext={isNext}>{t("auth.linkOver")}</AccountTitle>
      <AccountText>{t("auth.resetLinkOver")}</AccountText>
      <Link to="/forgotten-password" className={buttonVariants({ size: "lg" })}>
        {t("auth.newLink")}
      </Link>
      <div className="grid justify-items-center pt-1">
        <BackToLogIn />
      </div>
    </AccountStep>
  )
}
