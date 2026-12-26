import { MailIcon } from "lucide-react"
import { useState } from "react"
import { useForm } from "react-hook-form"
import { Trans, useTranslation } from "react-i18next"
import { useLocation } from "react-router"

import { ApiError } from "@/api/client"
import { askForNewPassword } from "@/api/emails"
import {
  AccountMark,
  AccountStep,
  AccountText,
  AccountTitle,
} from "@/components/account-text"
import { BackToLogIn } from "@/components/back-to-log-in"
import { Button } from "@/components/ui/button"
import { ErrorText, Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { emailError } from "@/lib/account-rules"
import { errorKey, textOf } from "@/lib/errors"

type Form = { email: string }

/** Asks for the address of the account, then says where to look. Never tells who has an account. */
export function ForgottenPasswordPage() {
  const { t } = useTranslation()
  const { state } = useLocation()
  const { register, handleSubmit, setError, formState } = useForm<Form>({
    // What was typed in the login page.
    defaultValues: { email: state?.email ?? "" },
  })
  const { errors, isSubmitting } = formState
  const [sentTo, setSentTo] = useState<string>()
  const [isBack, setIsBack] = useState(false)

  async function send({ email }: Form) {
    try {
      await askForNewPassword(email)
      setSentTo(email.trim())
    } catch (error) {
      const message = errorKey(error)
      const code = error instanceof ApiError ? error.code : undefined
      if (code === "invalid_email") setError("email", { message })
      else if (code === "email_quota_reached") setError("root", { message })
      else showErrorToast(t(message))
    }
  }

  if (sentTo !== undefined) {
    return (
      <LinkSent
        email={sentTo}
        onChangeEmail={() => {
          setSentTo(undefined)
          setIsBack(true)
        }}
      />
    )
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(send)(event)}
      className="grid gap-5"
    >
      <AccountTitle isNext={isBack}>{t("auth.forgottenTitle")}</AccountTitle>
      <AccountText>{t("auth.forgottenText")}</AccountText>
      <Field label={t("auth.email")} error={textOf(errors.email, t)}>
        <Input
          type="email"
          size="lg"
          autoComplete="email"
          {...register("email", { validate: emailError })}
        />
      </Field>
      {errors.root && (
        <ErrorText role="alert">{textOf(errors.root, t)}</ErrorText>
      )}
      <Button type="submit" size="lg" isPending={isSubmitting}>
        {t("auth.sendLink")}
      </Button>
      <div className="grid justify-items-center pt-1">
        <BackToLogIn />
      </div>
    </form>
  )
}

type LinkSentProps = { email: string; onChangeEmail: () => void }

function LinkSent({ email, onChangeEmail }: LinkSentProps) {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)

  async function sendAgain() {
    setIsPending(true)
    try {
      await askForNewPassword(email)
      showToast(t("auth.sentAgain"))
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AccountStep>
      <AccountMark icon={MailIcon} />
      <AccountTitle isNext>{t("auth.sentTitle")}</AccountTitle>
      <AccountText>
        <Trans
          i18nKey="auth.sentText"
          values={{ email }}
          components={{ b: <b /> }}
        />
      </AccountText>
      <AccountText>{t("auth.sentNothing")}</AccountText>
      <Button
        variant="outline"
        size="lg"
        isPending={isPending}
        onClick={() => void sendAgain()}
      >
        {t("auth.sendAgain")}
      </Button>
      <div className="grid justify-items-center gap-1 pt-1">
        <Button variant="link" size="sm" onClick={onChangeEmail}>
          {t("auth.otherEmail")}
        </Button>
        <BackToLogIn />
      </div>
    </AccountStep>
  )
}
