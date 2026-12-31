import { useTranslation } from "react-i18next"

import { Capsule } from "@/components/capsule"
import { cn } from "@/lib/utils"
import { WEEKDAYS, weekdayName, type Weekday } from "@/lib/weekdays"

type WeekRackProps = {
  weekdays: readonly Weekday[]
  intakesPerDay: number
  /** `lg` is for the grey surfaces of the sheet and of the form. It names the days. */
  size?: "default" | "lg"
}

/** One capsule for each day of the week, from Monday, cut into the intakes of this day. */
export function WeekRack({
  weekdays,
  intakesPerDay,
  size = "default",
}: WeekRackProps) {
  const { i18n } = useTranslation()
  const isLarge = size === "lg"

  return (
    <span aria-hidden="true" className="grid shrink-0 gap-1.25">
      <span className={cn("flex", isLarge ? "gap-1.5" : "gap-[3.5px]")}>
        {WEEKDAYS.map((day) => (
          <Capsule
            key={day}
            parts={weekdays.includes(day) ? intakesPerDay : 0}
            isOnMuted={isLarge}
            className={isLarge ? "h-11 w-4.25 gap-0.75" : "h-7 w-2.5 gap-0.5"}
          />
        ))}
      </span>
      {isLarge && (
        <span className="flex gap-1.5 text-center text-[12.5px] leading-4 text-muted-foreground">
          {WEEKDAYS.map((day) => (
            <span key={day} className="w-4.25">
              {weekdayName(day, i18n.language, "narrow")}
            </span>
          ))}
        </span>
      )}
    </span>
  )
}
