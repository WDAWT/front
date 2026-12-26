import { DumbbellIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** Beside a workout, like the picture of a supplement. */
export function WorkoutMini({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-photo bg-muted text-muted-foreground",
        className
      )}
    >
      <DumbbellIcon className="size-4.5 stroke-[1.5]" />
    </span>
  )
}
