import { useTranslation } from "react-i18next"

import type { useLatestDietDays } from "@/api/members"
import { DietCardSkeleton } from "@/components/diet-card"
import { DietDayCard } from "@/components/diet-day-card"
import { LoadError } from "@/components/load-error"
import { Avatar } from "@/components/ui/avatar"
import { dayOf } from "@/lib/dates"
import { ageOf } from "@/lib/notification"
import { dayLink } from "@/lib/opened"

/** On a phone, they scroll sideways and stop on a card. */
const listClassName =
  "-mx-4 flex [scrollbar-width:none] snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 *:min-w-0 max-md:*:w-76.5 max-md:*:shrink-0 max-md:*:snap-start md:mx-0 md:grid md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))] md:gap-3.5 md:overflow-visible md:px-0"

type LatestDaysProps = {
  query: ReturnType<typeof useLatestDietDays>
  now: Date
}

/** The latest days that members shared. */
export function LatestDays({ query, now }: LatestDaysProps) {
  const { i18n } = useTranslation()

  return (
    <>
      {query.error && (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      )}
      {query.isPending && (
        <div aria-hidden="true" className={listClassName}>
          {[0, 1, 2].map((index) => (
            <div key={index}>
              <DietCardSkeleton />
            </div>
          ))}
        </div>
      )}
      {query.data && (
        <ul className={listClassName}>
          {query.data.map((day) => (
            <li key={day.id}>
              <DietDayCard
                day={day}
                link={{
                  to: `/users/${day.owner.id}/days${dayLink(day.id).to}`,
                }}
                owner={
                  <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
                    <Avatar user={day.owner} className="size-7 text-[13px]" />
                    <span className="flex min-w-0 whitespace-pre">
                      <b className="truncate font-semibold text-foreground">
                        {day.owner.username}
                      </b>
                      {`, ${ageOf(day.created_at, dayOf(now), i18n)}`}
                    </span>
                  </p>
                }
                rackClassName="max-md:*:w-2.25"
              />
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
