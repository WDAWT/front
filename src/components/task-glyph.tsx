import { Capsule } from "@/components/capsule"
import { capsOf, type Cap, type Task } from "@/lib/task"
import { cn } from "@/lib/utils"

type TaskGlyphProps = {
  caps: Cap[]
  /** Its width, when the texts beside it must be in line. */
  className?: string
}

/** A task, drawn: one capsule for each set or round. The words are always beside it. */
export function TaskGlyph({ caps, className }: TaskGlyphProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-6.5 shrink-0 items-end gap-0.75", className)}
    >
      {caps.map(({ height, isSoft, parts }, index) => (
        <Capsule
          key={index}
          parts={parts}
          mostParts={parts}
          softParts={isSoft ? parts : 0}
          className="w-2 gap-[1.5px]"
          style={{ height: `${height}%` }}
        />
      ))}
    </span>
  )
}

const MOST_GLYPHS = 8

type WorkoutStripProps = {
  tasks: Task[]
  className?: string
}

/** The tasks of a workout, one after the other. */
export function WorkoutStrip({ tasks, className }: WorkoutStripProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex flex-wrap gap-x-3.5 gap-y-1.5", className)}
    >
      {tasks.slice(0, MOST_GLYPHS).map((task, index) => (
        <TaskGlyph key={index} caps={capsOf(task)} />
      ))}
    </span>
  )
}
