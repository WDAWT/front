import { CalendarDaysIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import type { DietDay, Workout } from "@/api/members"
import { DietSheetHead } from "@/components/diet-sheet"
import { Notice } from "@/components/notice"
import { WorkoutStrip } from "@/components/task-glyph"
import { TaskList } from "@/components/task-list"
import { Figure } from "@/components/ui/figure"
import {
  Sheet,
  SheetBody,
  SheetFooter,
  type SheetBack,
} from "@/components/ui/sheet"
import { exerciseCount, taskCount, usedInText } from "@/lib/workout"

type WorkoutSheetProps = {
  isOpen: boolean
  /** Still there while the sheet closes. */
  workout?: Workout
  /** Those that hold it. */
  days: DietDay[]
  back?: SheetBack
  onClose: (reason: string) => void
  /** With its figures: what its owner did of it. */
  progress?: ReactNode
  /** At the bottom, for its owner or an admin. */
  buttons?: ReactNode
  /** What opens above it. */
  children?: ReactNode
}

export function WorkoutSheet({
  isOpen,
  workout,
  days,
  back,
  onClose,
  progress,
  buttons,
  children,
}: WorkoutSheetProps) {
  const { i18n } = useTranslation()

  return (
    <Sheet isOpen={isOpen} onClose={onClose} isNarrow>
      {workout && (
        <>
          <SheetBody>
            <DietSheetHead item={workout} back={back} />
            <div className="grid items-center gap-3 rounded-tile bg-muted p-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-8 md:gap-y-1 md:px-5 md:py-4.5">
              <p className="flex items-baseline gap-2 md:block">
                <Figure>{taskCount(workout.tasks, i18n)}</Figure>
                <span className="text-sm text-muted-foreground">
                  {exerciseCount(workout.tasks, i18n)}
                </span>
              </p>
              <WorkoutStrip tasks={workout.tasks} className="md:justify-end" />
              {progress}
            </div>
            <TaskList tasks={workout.tasks} />
            {days.length > 0 && (
              <Notice icon={CalendarDaysIcon}>{usedInText(days, i18n)}</Notice>
            )}
          </SheetBody>
          {buttons && <SheetFooter>{buttons}</SheetFooter>}
          {children}
        </>
      )}
    </Sheet>
  )
}
