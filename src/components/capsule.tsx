import type { CSSProperties } from "react"

import { cn } from "@/lib/utils"

type CapsuleProps = {
  /** In how many equal parts it is cut. It is empty without any. */
  parts: number
  mostParts?: number
  /** How many of them are lighter, from the bottom. */
  softParts?: number
  /** On a grey surface, an empty one is darker. */
  isOnMuted?: boolean
  /** Its size, when its rack does not give it. */
  className?: string
  style?: CSSProperties
}

/** One of those that make a rack: a day of the week, an hour of the day, or a set of a task. */
export function Capsule({
  parts: allParts,
  mostParts = 4,
  softParts = 0,
  isOnMuted,
  className,
  style,
}: CapsuleProps) {
  const parts = Math.min(allParts, mostParts)
  const isFull = parts > 0
  const empty = isOnMuted ? "bg-pill-empty-deep" : "bg-pill-empty"

  return (
    <span
      className={cn("flex flex-col overflow-hidden rounded-full", className)}
      style={style}
    >
      {Array.from({ length: Math.max(parts, 1) }, (_, part) => (
        <i
          key={part}
          className={cn(
            "flex-1",
            !isFull
              ? empty
              : part < parts - softParts
                ? "bg-pill"
                : "bg-pill-soft"
          )}
        />
      ))}
    </span>
  )
}
