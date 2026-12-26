import { CheckIcon, MailIcon } from "lucide-react"
import { useState } from "react"
import { Trans, useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { useMe } from "@/api/me"
import { Button, buttonVariants } from "@/components/ui/button"
import { FIX_EMAIL_LINK, onPage } from "@/lib/opened"
import { useConfirmationLink } from "@/lib/use-confirmation-link"
import { cn } from "@/lib/utils"

/** Under the bar of every page, until the member confirms their address. */
export function EmailReminder() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { data: me } = useMe()
  const [sentTo, setSentTo] = useState<string>()
  const link = useConfirmationLink(() => setSentTo(me?.email))

  if (!me || me.email_verified) return null
  const { email } = me
  // Another address may have taken its place.
  const isSent = sentTo === email
  const Icon = isSent ? CheckIcon : MailIcon
  return (
    <div className="grid min-h-13 justify-items-start gap-x-4.5 bg-accent px-4 pt-3 pb-1.5 text-sm leading-[1.45] text-accent-foreground md:flex md:items-center md:justify-center md:px-7 md:py-1.25">
      <p role="status" className="flex min-w-0 gap-2.5 md:items-center">
        <Icon className="shrink-0" />
        <span className="min-w-0 wrap-anywhere">
          <Trans
            i18nKey={isSent ? "email.reminded" : "email.remind"}
            values={{ email }}
            components={{ b: <b /> }}
          />
        </span>
      </p>
      {!isSent && (
        <div className="flex shrink-0 gap-0.5 max-md:ml-4.5">
          <Button
            variant="link"
            size="sm"
            className="leading-[inherit] hover:bg-card"
            {...link}
          >
            {t("email.getLink")}
          </Button>
          <Link
            {...onPage(FIX_EMAIL_LINK, "/settings", pathname)}
            className={cn(
              buttonVariants({ variant: "link", size: "sm" }),
              "leading-[inherit] hover:bg-card"
            )}
          >
            {t("email.fix")}
          </Link>
        </div>
      )}
    </div>
  )
}
