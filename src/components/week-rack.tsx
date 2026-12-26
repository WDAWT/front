import { Capsule } from "@/components/capsule"
import { cn } from "@/lib/utils"

const DAYS = [0, 1, 2, 3, 4, 5, 6]

type WeekRackProps = {
  daysPerWeek: number
  intakesPerDay: number
  /** `lg` is for the grey surfaces of the sheet and of the form. */
  size?: "default" | "lg"
}

/** Seven capsules for the days of the week, cut into the intakes of a day. */
export function WeekRack({
  daysPerWeek,
  intakesPerDay,
  size = "default",
}: WeekRackProps) {
  const isLarge = size === "lg"

  return (
    <span
      aria-hidden="true"
      className={cn("flex shrink-0", isLarge ? "gap-1.5" : "gap-[3.5px]")}
    >
      {DAYS.map((day) => (
        <Capsule
          key={day}
          parts={day < daysPerWeek ? intakesPerDay : 0}
          isOnMuted={isLarge}
          className={isLarge ? "h-11 w-4.25 gap-0.75" : "h-7 w-2.5 gap-0.5"}
        />
      ))}
    </span>
  )
}
