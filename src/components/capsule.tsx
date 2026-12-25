import { cn } from "@/lib/utils"

const MOST_PARTS = 4

type CapsuleProps = {
  /** In how many equal parts it is cut. It is empty without any. */
  parts: number
  /** On a grey surface, an empty one is darker. */
  isOnMuted?: boolean
  /** Its size, when its rack does not give it. */
  className?: string
}

/** One of those that make a rack: a day of the week, or an hour of the day. */
export function Capsule({ parts, isOnMuted, className }: CapsuleProps) {
  const isFull = parts > 0
  const empty = isOnMuted ? "bg-pill-empty-deep" : "bg-pill-empty"

  return (
    <span
      className={cn("flex flex-col overflow-hidden rounded-full", className)}
    >
      {Array.from(
        { length: Math.min(Math.max(parts, 1), MOST_PARTS) },
        (_, part) => (
          <i key={part} className={cn("flex-1", isFull ? "bg-pill" : empty)} />
        )
      )}
    </span>
  )
}
