import { CheckIcon } from "lucide-react"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { changeCalendarAddress, type MyCalendar } from "@/api/restock-emails"
import { CalendarIcon } from "@/components/icons"
import { SettingsLine } from "@/components/settings-section"
import { Button, buttonVariants } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { AlertDialog, AlertDialogContent } from "@/components/ui/dialog"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { calendarHint } from "@/lib/calendar"
import { dayOf } from "@/lib/dates"
import { errorKey } from "@/lib/errors"
import { linkWithToken } from "@/lib/link-token"
import { useNow } from "@/lib/use-now"

/** The calendar that says the day to buy again, in the settings. */
export function CalendarLine({ calendar }: { calendar: MyCalendar }) {
  const { t, i18n } = useTranslation()
  const today = dayOf(useNow())
  const isConnected = calendar.status === "connected"
  const page = linkWithToken("/calendar", calendar.token)
  const link = useRef<HTMLAnchorElement>(null)
  const [isAsking, setIsAsking] = useState(false)
  const [isPending, setIsPending] = useState(false)

  /** Too late to say no once it is being changed. */
  function cancel() {
    if (!isPending) setIsAsking(false)
  }

  async function confirm() {
    setIsPending(true)
    try {
      await changeCalendarAddress()
      setIsAsking(false)
      showToast(t("calendar.changed"))
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <SettingsLine isWide>
      <div className="min-w-0">
        <b>{t("calendar.title")}</b>
        {isConnected && (
          <Chip className="ml-2.5 align-[1px]">
            <CheckIcon />
            {t("calendar.connected")}
          </Chip>
        )}
        <p className="text-sm text-muted-foreground">
          {calendarHint(calendar, today, i18n)}
        </p>
      </div>
      {isConnected ? (
        <div className="-my-2 -mr-2.5 grid shrink-0 justify-items-end max-md:-mx-2.5 max-md:-mt-3 max-md:flex max-md:w-[calc(100%+20px)] max-md:flex-wrap">
          <Link
            ref={link}
            to={page}
            className={buttonVariants({ variant: "link", size: "sm" })}
          >
            {t("calendar.connectAnother")}
          </Link>
          <Button
            variant="link-quiet"
            size="sm"
            onClick={() => setIsAsking(true)}
          >
            {t("calendar.changeAddress")}
          </Button>
        </div>
      ) : (
        <Link
          ref={link}
          to={page}
          className={buttonVariants({
            variant: "outline",
            className: "max-md:w-full",
          })}
        >
          <CalendarIcon />
          {t("calendar.add")}
        </Link>
      )}
      <AlertDialog open={isAsking} onOpenChange={cancel}>
        <AlertDialogContent
          title={t("calendar.changeTitle")}
          text={t("calendar.changeText")}
          // What opened the question goes away with the former address.
          finalFocus={isConnected ? undefined : link}
        >
          <Button variant="outline" disabled={isPending} onClick={cancel}>
            {t("common.cancel")}
          </Button>
          <Button isPending={isPending} onClick={() => void confirm()}>
            {t("calendar.change")}
          </Button>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsLine>
  )
}
