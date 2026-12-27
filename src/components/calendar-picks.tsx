import { ChevronRightIcon, ExternalLinkIcon } from "lucide-react"
import type { ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { AccountMark } from "@/components/account-text"
import { CalendarIcon } from "@/components/icons"
import { Button, buttonVariants } from "@/components/ui/button"
import type { CalendarName, calendarLinks } from "@/lib/calendar"
import { ignoreSecondClick } from "@/lib/ignore-second-click"
import { useFocusWhen } from "@/lib/use-focus-when"

type CalendarLinks = ReturnType<typeof calendarLinks>

/** The names of their texts. */
const CALENDARS = [
  { name: "apple", accounts: "appleDevices" },
  { name: "outlook", accounts: "outlookAccounts" },
  { name: "outlookWork", accounts: "outlookWorkAccounts" },
] as const

const FINISH = {
  apple: { title: "appleTitle", text: "appleText", open: "openApple" },
  outlook: { title: "outlookTitle", text: "outlookText", open: "openOutlook" },
  outlookWork: {
    title: "outlookTitle",
    text: "outlookText",
    open: "openOutlook",
  },
} as const

type CalendarPicksProps = {
  links: CalendarLinks
  /** One of them has the calendar already. */
  isConnected: boolean
  /** The one that was picked before: it gets the focus back. */
  from?: CalendarName
  onPick: (name: CalendarName) => void
}

/** Each one opens a calendar, which offers to subscribe to the address. */
export function CalendarPicks({
  links,
  isConnected,
  from,
  onPick,
}: CalendarPicksProps) {
  const { t } = useTranslation()

  return (
    <section
      onClickCapture={ignoreSecondClick}
      className="rounded-panel border bg-card px-2 pt-2 pb-2.5"
    >
      <p className="px-2.5 pt-2.5 pb-3 md:px-3.5 md:pt-3 md:pb-3.5">
        {t(isConnected ? "calendar.pickAnother" : "calendar.pick")}
      </p>
      <ul>
        {CALENDARS.map(({ name, accounts }) => (
          <li key={name} className="group grid min-h-17 not-first:border-t">
            <CalendarLink
              name={name}
              links={links}
              isNext={name === from}
              onClick={() => onPick(name)}
              className="flex items-center gap-3 rounded-card p-2.5 group-not-first:rounded-t-none group-not-last:rounded-b-none hover:bg-muted md:gap-4 md:px-3.5"
            >
              <CalendarIcon className="shrink-0 text-accent-foreground" />
              <span className="grid min-w-0">
                <b className="font-strong">{t(`calendar.${name}`)}</b>
                <span className="text-sm text-muted-foreground">
                  {t(`calendar.${accounts}`)}
                </span>
              </span>
              {name === "apple" ? (
                <ChevronRightIcon className="ml-auto size-4.5 shrink-0 text-muted-foreground" />
              ) : (
                <ExternalLinkIcon className="ml-auto size-4.5 shrink-0 text-muted-foreground" />
              )}
            </CalendarLink>
          </li>
        ))}
      </ul>
    </section>
  )
}

type FinishInCalendarProps = {
  name: CalendarName
  links: CalendarLinks
  onBack: () => void
}

/** The rest happens in the calendar that was picked. */
export function FinishInCalendar({
  name,
  links,
  onBack,
}: FinishInCalendarProps) {
  const { t } = useTranslation()
  const { title, text, open } = FINISH[name]
  const heading = useFocusWhen<HTMLHeadingElement>(true)

  return (
    <section
      onClickCapture={ignoreSecondClick}
      className="grid justify-items-start gap-3 rounded-panel border bg-card px-4.5 py-5 md:p-6"
    >
      <AccountMark icon={CalendarIcon} />
      <h2
        ref={heading}
        tabIndex={-1}
        className="mt-1 text-figure font-strong outline-none"
      >
        {t(`calendar.${title}`)}
      </h2>
      <p className="text-muted-foreground">{t(`calendar.${text}`)}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-2 max-md:w-full">
        <CalendarLink
          name={name}
          links={links}
          className={buttonVariants({
            variant: "outline",
            className: "max-md:w-full",
          })}
        >
          {t(`calendar.${open}`)}
        </CalendarLink>
        <Button variant="link-quiet" size="sm" onClick={onBack}>
          {t("calendar.pickOther")}
        </Button>
      </div>
    </section>
  )
}

type CalendarLinkProps = ComponentProps<"a"> & {
  name: CalendarName
  links: CalendarLinks
  isNext?: boolean
}

/** A device of Apple asks in front of the page. Outlook is another site. */
function CalendarLink({
  name,
  links,
  isNext = false,
  ...props
}: CalendarLinkProps) {
  const link = useFocusWhen<HTMLAnchorElement>(isNext)

  return (
    <a
      ref={link}
      href={links[name]}
      {...(name !== "apple" && {
        target: "_blank",
        rel: "noopener noreferrer",
      })}
      {...props}
    />
  )
}
