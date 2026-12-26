import { CheckIcon, ClockIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { Me } from "@/api/me"
import { Button, buttonVariants } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { showToast } from "@/components/ui/toast"
import { FIX_EMAIL_LINK } from "@/lib/opened"
import { useConfirmationLink } from "@/lib/use-confirmation-link"

/** The address of the member. It never changes in this field. */
export function MyEmail({ me }: { me: Me }) {
  const { t } = useTranslation()
  const { email, email_verified: isConfirmed } = me
  const link = useConfirmationLink(() =>
    showToast(t("email.linkSent", { email }))
  )

  return (
    <div className="grid gap-1.75">
      <Field
        label={t("settings.email")}
        chip={
          <Chip
            variant={isConfirmed ? "default" : "warning"}
            className="-my-0.5"
          >
            {isConfirmed ? <CheckIcon /> : <ClockIcon />}
            {t(isConfirmed ? "email.confirmed" : "email.unconfirmed")}
          </Chip>
        }
        hint={t(isConfirmed ? "settings.emailHint" : "email.unconfirmedHint")}
      >
        <Input type="email" readOnly value={email} />
      </Field>
      {!isConfirmed && (
        <div className="-mt-1 -mb-3 -ml-2.5 flex flex-wrap gap-x-1">
          <Button variant="link" size="sm" {...link}>
            {t("email.getLink")}
          </Button>
          <Link
            {...FIX_EMAIL_LINK}
            className={buttonVariants({ variant: "link", size: "sm" })}
          >
            {t("email.fix")}
          </Link>
        </div>
      )}
    </div>
  )
}
