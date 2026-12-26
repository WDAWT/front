import { CheckIcon, MailIcon } from "lucide-react"
import { useRef, useState } from "react"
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
  const sentence = useRef<HTMLParagraphElement>(null)
  const buttons = useRef<HTMLDivElement>(null)
  const link = useConfirmationLink(() => {
    // The buttons go away, and the focus with them.
    if (buttons.current?.contains(document.activeElement)) {
      sentence.current?.focus()
    }
    setSentTo(me?.email)
  })

  // The links of an address stop working when another one takes its place, even for a while.
  if (me && sentTo !== undefined && sentTo !== me.email) setSentTo(undefined)

  if (!me || me.email_verified) return null
  const { email } = me
  const isSent = sentTo !== undefined
  const Icon = isSent ? CheckIcon : MailIcon
  return (
    <div className="grid min-h-13 justify-items-start gap-x-4.5 bg-accent px-4 pt-3 pb-1.5 text-sm leading-[1.45] text-accent-foreground md:flex md:items-center md:justify-center md:px-7 md:py-1.25">
      <p
        ref={sentence}
        role="status"
        tabIndex={-1}
        className="flex min-w-0 gap-2.5 outline-none md:items-center"
      >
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
        <div ref={buttons} className="flex shrink-0 gap-0.5 max-md:ml-4.5">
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
