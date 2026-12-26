import { useTranslation } from "react-i18next"

import { Capsule } from "@/components/capsule"
import { countByHour, hourText } from "@/lib/times"
import { cn } from "@/lib/utils"

const LAST_HOUR = 23
const MARKS = [0, 6, 12, 18]

type HoursRackProps = {
  /** When the meals of a day start. */
  times: string[]
  className?: string
}

/** Twenty-four capsules, from midnight to 11 PM: full when a meal starts in that hour. */
export function HoursRack({ times, className }: HoursRackProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex justify-between *:h-7 *:w-2.5 *:gap-0.5", className)}
    >
      <Capsules times={times} />
    </span>
  )
}

/** The same one, large, with some hours under it. */
export function LargeHoursRack({
  times,
  isOnMuted,
}: {
  times: string[]
  isOnMuted?: boolean
}) {
  const { i18n } = useTranslation()

  return (
    <div
      aria-hidden="true"
      className="w-full [--capsule:9.5px] md:[--capsule:20px]"
    >
      <div className="flex justify-between *:h-8 *:w-(--capsule) *:gap-0.5 md:*:h-11 md:*:gap-0.75">
        <Capsules times={times} isOnMuted={isOnMuted} />
      </div>
      <div className="relative mt-2 h-4.5 text-xs leading-[1.4] text-muted-foreground tabular-nums">
        {MARKS.map((hour) => (
          <span
            key={hour}
            className="absolute whitespace-nowrap"
            // The left edge of its capsule.
            style={{
              left: `calc((100% - var(--capsule)) * ${hour} / ${LAST_HOUR})`,
            }}
          >
            {hourText(hour, i18n.language)}
          </span>
        ))}
      </div>
    </div>
  )
}

function Capsules({
  times,
  isOnMuted,
}: {
  times: string[]
  isOnMuted?: boolean
}) {
  return countByHour(times).map((count, hour) => (
    <Capsule key={hour} parts={count} isOnMuted={isOnMuted} />
  ))
}
