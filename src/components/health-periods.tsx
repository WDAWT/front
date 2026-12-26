import { useTranslation } from "react-i18next"

import type { HealthPeriods } from "@/api/health"
import { Toggle } from "@/components/ui/toggle"
import { shortWeekday, weekEnds } from "@/lib/dates"
import { entryName } from "@/lib/health"
import { cn } from "@/lib/utils"

type HealthPeriodsChoiceProps = {
  periods: HealthPeriods
  /** The one that is being filled in. */
  chosen: string
  onChoose: (item: HealthPeriods["items"][number]) => void
  disabled: boolean
  /** The day in Paris. */
  today: string
}

/** The days that can be filled in, or the weeks, from the oldest to now. */
export function HealthPeriodsChoice({
  periods: { period, items },
  chosen,
  onChoose,
  disabled,
  today,
}: HealthPeriodsChoiceProps) {
  const { t, i18n } = useTranslation()
  const { language } = i18n
  const isDaily = period === "day"

  /** Two lines: which one it is, and its date. */
  function wordsOf(starts_on: string, isNow: boolean) {
    if (isDaily) {
      return [
        isNow ? t("health.today") : shortWeekday(starts_on, language),
        `${Number(starts_on.slice(8))}`,
      ]
    }
    return [
      t(isNow ? "health.thisWeek" : "health.lastWeek"),
      t("health.weekShort", weekEnds(starts_on, language, today, "short")),
    ]
  }

  return (
    <div
      role="group"
      aria-label={t(isDaily ? "health.whichDay" : "health.whichWeek")}
      className={cn(
        "grid gap-1 md:gap-1.5",
        isDaily ? "grid-cols-7" : "grid-cols-2"
      )}
    >
      {[...items].reverse().map((item) => {
        const { starts_on, entry } = item
        const [word, date] = wordsOf(starts_on, item === items[0])
        const name = entryName({ period, starts_on }, i18n, today)
        return (
          <Toggle
            key={starts_on}
            variant="tile"
            aria-label={t(entry ? "health.filled" : "health.notFilled", {
              name,
            })}
            pressed={starts_on === chosen}
            onPressedChange={() => onChoose(item)}
            disabled={disabled}
          >
            <span>{word}</span>
            <b className="text-heading font-strong text-foreground tabular-nums group-data-pressed:text-inherit">
              {date}
            </b>
            <i
              className={cn(
                "mt-1.25 h-1.75 w-5 rounded-full md:w-6",
                entry
                  ? "bg-pill"
                  : "bg-pill-empty group-data-pressed:bg-pill-soft"
              )}
            />
          </Toggle>
        )
      })}
    </div>
  )
}
