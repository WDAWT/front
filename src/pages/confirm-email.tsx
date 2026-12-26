import { CheckIcon, ClockIcon, MailIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate } from "react-router"

import { ApiError } from "@/api/client"
import { confirmEmail } from "@/api/emails"
import {
  AccountMark,
  AccountStep,
  AccountText,
  AccountTitle,
} from "@/components/account-text"
import { Button, buttonVariants } from "@/components/ui/button"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"
import { tokenOf } from "@/lib/link-token"

/** What the link of the first e-mail opens. Works on any device, without logging in. */
export function ConfirmEmailPage() {
  const { t } = useTranslation()
  const { pathname, hash, state } = useLocation()
  const navigate = useNavigate()
  const token = tokenOf(hash)
  const [refused, setRefused] = useState<string>()
  const [hasAnswer, setHasAnswer] = useState(false)
  const [isPending, setIsPending] = useState(false)

  // Some mailboxes open the links by themselves: only a click confirms.
  async function confirm(token: string) {
    setIsPending(true)
    try {
      await confirmEmail(token)
      setHasAnswer(true)
      // In its place: the link has served.
      await navigate(pathname, { replace: true, state: { isConfirmed: true } })
    } catch (error) {
      if (error instanceof ApiError && error.code === "invalid_link") {
        setHasAnswer(true)
        setRefused(token)
      } else {
        showErrorToast(t(errorKey(error)))
      }
    } finally {
      setIsPending(false)
    }
  }

  if (token && token !== refused) {
    return (
      <div className="grid gap-5">
        <AccountMark icon={MailIcon} />
        <AccountTitle>{t("auth.confirmTitle")}</AccountTitle>
        <AccountText>{t("auth.confirmText")}</AccountText>
        <Button
          size="lg"
          isPending={isPending}
          onClick={() => void confirm(token)}
        >
          {t("auth.confirm")}
        </Button>
      </div>
    )
  }

  if (!token && state?.isConfirmed) {
    return (
      <AccountStep>
        <AccountMark icon={CheckIcon} />
        <AccountTitle isNext={hasAnswer}>
          {t("auth.confirmedTitle")}
        </AccountTitle>
        <AccountText>{t("auth.confirmedText")}</AccountText>
        <Link to="/" className={buttonVariants({ size: "lg" })}>
          {t("auth.goHome")}
        </Link>
      </AccountStep>
    )
  }

  return (
    <AccountStep>
      <AccountMark icon={ClockIcon} isOff />
      <AccountTitle isNext={hasAnswer}>{t("auth.linkOver")}</AccountTitle>
      <AccountText>{t("auth.confirmLinkOver")}</AccountText>
      <Link to="/login" className={buttonVariants({ size: "lg" })}>
        {t("auth.logIn")}
      </Link>
    </AccountStep>
  )
}
