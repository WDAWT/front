import { cn } from "@/lib/utils"

const DAYS = [0, 1, 2, 3, 4, 5, 6]
const MOST_PARTS = 4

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
      {DAYS.map((day) => {
        const isFull = day < daysPerWeek
        const parts = isFull ? Math.min(intakesPerDay, MOST_PARTS) : 1
        const colour = isLarge ? "bg-pill-empty-deep" : "bg-pill-empty"
        return (
          <span
            key={day}
            className={cn(
              "flex flex-col overflow-hidden rounded-full",
              isLarge ? "h-11 w-4.25 gap-0.75" : "h-7 w-2.5 gap-0.5"
            )}
          >
            {Array.from({ length: parts }, (_, part) => (
              <i
                key={part}
                className={cn("flex-1", isFull ? "bg-pill" : colour)}
              />
            ))}
          </span>
        )
      })}
    </span>
  )
}
