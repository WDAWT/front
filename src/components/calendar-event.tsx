import { useTranslation } from "react-i18next"

import type { SharedCalendar } from "@/api/calendar"
import { calendarPage, longDate } from "@/lib/dates"

/** What the calendar will show: one day, and what to buy again. */
export function CalendarEvent({
  calendar: { status, event },
}: {
  calendar: SharedCalendar
}) {
  const { t, i18n } = useTranslation()
  if (!event) {
    return (
      <Card>
        <What title={t("calendar.empty")}>
          <p className="text-muted-foreground">
            {t(
              status === "connected"
                ? "calendar.emptyConnected"
                : "calendar.emptyText"
            )}
          </p>
        </What>
      </Card>
    )
  }

  const { month, date, weekday } = calendarPage(event.day, i18n.language)
  return (
    <Card>
      <time
        dateTime={event.day}
        className="grid w-16 shrink-0 justify-items-center rounded-card bg-accent pt-2 pb-2.25 text-hint leading-4.5 font-semibold text-accent-foreground md:w-19"
      >
        <span className="sr-only">{longDate(event.day, i18n.language)}</span>
        <span aria-hidden="true">{month}</span>
        <b
          aria-hidden="true"
          className="text-[28px] leading-8 font-bold tracking-[-0.02em]"
        >
          {date}
        </b>
        <span aria-hidden="true">{weekday}</span>
      </time>
      <What title={t("calendar.event")}>
        <p className="text-muted-foreground">{t("calendar.allDay")}</p>
        <p className="wrap-anywhere">{event.supplements.join(", ")}</p>
      </What>
    </Card>
  )
}

const Card = ({ children }: { children: React.ReactNode }) => (
  <section className="flex items-start gap-3.5 rounded-panel border bg-card p-4 md:items-center md:gap-4.5 md:px-5 md:py-4.5">
    {children}
  </section>
)

const What = ({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) => (
  <div className="grid min-w-0 gap-0.5">
    <h2 className="text-lg leading-[1.35] font-strong text-balance">{title}</h2>
    {children}
  </div>
)
