import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"

import { useFocusWhen } from "@/lib/use-focus-when"
import { cn } from "@/lib/utils"

type CalendarNoteProps = {
  icon: LucideIcon
  /** There is nothing to do. */
  isGood?: boolean
  /** It has just become true: it gets the focus. */
  isNew?: boolean
  children: ReactNode
}

/** Above the event: whether a calendar has the right day. */
export function CalendarNote({
  icon: Icon,
  isGood = false,
  isNew = false,
  children,
}: CalendarNoteProps) {
  const note = useFocusWhen<HTMLParagraphElement>(isNew)

  return (
    <p
      ref={note}
      tabIndex={isNew ? -1 : undefined}
      className={cn(
        "flex gap-3 rounded-card px-4.5 py-3.5 outline-none",
        isGood
          ? "bg-accent text-accent-foreground"
          : "bg-warning text-warning-foreground"
      )}
    >
      <Icon className="mt-0.5 shrink-0" />
      <span className="min-w-0">{children}</span>
    </p>
  )
}
