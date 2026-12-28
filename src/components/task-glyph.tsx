import { Capsule } from "@/components/capsule"
import { capsOf, type Cap, type Task } from "@/lib/task"
import { cn } from "@/lib/utils"

const SIZES = {
  /** On the home page. */
  sm: { glyph: "h-5 gap-0.5", cap: "w-1", strip: "flex-nowrap gap-x-2" },
  /** In the history. */
  md: {
    glyph: "h-5.5 gap-0.75",
    cap: "w-1.5",
    strip: "flex-nowrap gap-x-2.75",
  },
  default: {
    glyph: "h-6.5 gap-0.75",
    cap: "w-2",
    strip: "flex-wrap gap-x-3.5 gap-y-1.5",
  },
}
type Size = keyof typeof SIZES

type TaskGlyphProps = {
  caps: Cap[]
  size?: Size
  /** Its width, when the texts beside it must be in line. */
  className?: string
}

/** A task, drawn: one capsule for each set or round. The words are always beside it. */
export function TaskGlyph({
  caps,
  size = "default",
  className,
}: TaskGlyphProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex shrink-0 items-end", SIZES[size].glyph, className)}
    >
      {caps.map(({ height, isSoft, parts }, index) => (
        <Capsule
          key={index}
          parts={parts}
          mostParts={parts}
          softParts={isSoft ? parts : 0}
          className={cn("gap-[1.5px]", SIZES[size].cap)}
          style={{ height: `${height}%` }}
        />
      ))}
    </span>
  )
}

const MOST_GLYPHS = 8

type TaskStripProps = {
  /** The capsules of each task. */
  tasks: Cap[][]
  size?: Size
  className?: string
}

/** The tasks of a workout, one after the other: what is planned, or what was done. */
export function TaskStrip({
  tasks,
  size = "default",
  className,
}: TaskStripProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex", SIZES[size].strip, className)}
    >
      {tasks.slice(0, MOST_GLYPHS).map((caps, index) => (
        <TaskGlyph key={index} caps={caps} size={size} />
      ))}
    </span>
  )
}

type WorkoutStripProps = {
  tasks: Task[]
  className?: string
}

export function WorkoutStrip({ tasks, className }: WorkoutStripProps) {
  return <TaskStrip tasks={tasks.map(capsOf)} className={className} />
}
