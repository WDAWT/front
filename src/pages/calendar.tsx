import { CheckIcon, ClockIcon, CircleAlertIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Trans, useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { useCalendar } from "@/api/calendar"
import { isNotFound } from "@/api/client"
import { settleSession, useSession } from "@/api/session"
import { AccountMark } from "@/components/account-text"
import { BackLink } from "@/components/back-link"
import { CalendarEvent } from "@/components/calendar-event"
import { CalendarHelp } from "@/components/calendar-help"
import { CalendarNote } from "@/components/calendar-note"
import { CalendarPicks, FinishInCalendar } from "@/components/calendar-picks"
import { LanguageButton, ThemeButton } from "@/components/display-buttons"
import { LoadError } from "@/components/load-error"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Wordmark } from "@/components/wordmark"
import {
  calendarLinks,
  whenRead,
  wrongDay,
  type CalendarName,
} from "@/lib/calendar"
import { readConfig } from "@/lib/config"
import { dayInText, dayOf } from "@/lib/dates"
import { tokenOf } from "@/lib/link-token"
import { useNow } from "@/lib/use-now"

/** What the button of the restock e-mails opens. Works on any device, without logging in. */
export function CalendarPage() {
  const token = tokenOf(useLocation().hash)
  const session = useSession()

  // A session that expires here changes nothing: it must not lead to the login page later.
  useEffect(settleSession, [session])

  return (
    <>
      <header className="flex h-15 items-center justify-between border-b bg-card pr-2 pl-4.5 md:h-17 md:px-7">
        <Wordmark isShort />
        <div className="flex gap-1">
          <LanguageButton />
          <ThemeButton />
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-150 gap-3.5 px-4 pt-6 pb-10 *:min-w-0 has-data-[slot=back-link]:pt-1 md:gap-4 md:px-5 md:pt-10 md:pb-16 md:has-data-[slot=back-link]:pt-2">
        <BackLink className="-mb-2.5" />
        {token ? <Calendar key={token} token={token} /> : <AddressOver />}
      </main>
    </>
  )
}

/** Where the member is, once they have picked a calendar. */
type Step =
  | { name: "picking"; from?: CalendarName }
  | { name: "finishing"; to: CalendarName; wasConnected: boolean }
  | { name: "connected" }

function Calendar({ token }: { token: string }) {
  const { t, i18n } = useTranslation()
  const now = useNow()
  const [step, setStep] = useState<Step>({ name: "picking" })
  const isFinishing = step.name === "finishing"
  const {
    data: calendar,
    error,
    refetch,
  } = useCalendar(token, isFinishing && !step.wasConnected)
  const isConnected = calendar?.status === "connected"

  // The calendar that was picked has read the address.
  if (isFinishing && !step.wasConnected && isConnected) {
    setStep({ name: "connected" })
  }

  // Also when the address changes while the page is open.
  if (isNotFound(error)) return <AddressOver />
  if (!calendar) {
    return error ? (
      <LoadError error={error} onRetry={() => void refetch()} />
    ) : (
      <>
        <Skeleton className="mb-1 h-9 w-3/5" />
        <Skeleton className="h-31 rounded-panel" />
        <Skeleton className="h-74 rounded-panel" />
      </>
    )
  }

  const links = calendarLinks(readConfig().apiUrl, token, t("calendar.name"))
  const oldDay = wrongDay(calendar, dayOf(now))

  function title() {
    if (isConnected) return t("calendar.mine")
    return t(oldDay ? "calendar.update" : "calendar.add")
  }

  return (
    <>
      <h1 className="mb-1 text-3xl font-bold max-md:text-[26px]">{title()}</h1>
      {oldDay && (
        <CalendarNote icon={CircleAlertIcon}>
          <Trans
            i18nKey="calendar.fileOutdated"
            values={{ day: dayInText(oldDay, i18n.language, dayOf(now)) }}
            components={{ b: <b /> }}
          />
        </CalendarNote>
      )}
      {isConnected && (
        <CalendarNote icon={CheckIcon} isGood isNew={step.name === "connected"}>
          <Trans
            i18nKey="calendar.isConnected"
            values={{ when: whenRead(calendar.read_at!, now, i18n) }}
            components={{ b: <b /> }}
          />
        </CalendarNote>
      )}
      <CalendarEvent calendar={calendar} />
      {isFinishing ? (
        <FinishInCalendar
          name={step.to}
          links={links}
          onBack={() => setStep({ name: "picking", from: step.to })}
        />
      ) : (
        <CalendarPicks
          links={links}
          isConnected={isConnected}
          from={step.name === "picking" ? step.from : undefined}
          onPick={(to) =>
            setStep({ name: "finishing", to, wasConnected: isConnected })
          }
        />
      )}
      <CalendarHelp links={links} hasEvent={calendar.event !== null} />
    </>
  )
}

/** The member has changed the address, or the link is not whole. */
function AddressOver() {
  const { t } = useTranslation()

  return (
    <div className="mx-auto mt-12 grid max-w-110 justify-items-start gap-4 rounded-panel border bg-card p-7">
      <AccountMark icon={ClockIcon} isOff />
      <h1 className="text-[26px] leading-[1.2] font-bold tracking-[-0.02em]">
        {t("auth.linkOver")}
      </h1>
      <p className="text-muted-foreground">{t("calendar.gone")}</p>
      <Link
        to="/settings#reminders"
        className={buttonVariants({ className: "w-full" })}
      >
        {t("calendar.openSettings")}
      </Link>
    </div>
  )
}
