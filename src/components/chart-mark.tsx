import type { Color } from "@/lib/chart"
import { cn } from "@/lib/utils"

/** The colour of a curve, for what it holds: `bg-(--curve)` or `stroke-(--curve)`. */
export const curveClassName: Record<Color, string> = {
  1: "[--curve:var(--chart-1)]",
  2: "[--curve:var(--chart-2)]",
  3: "[--curve:var(--chart-3)]",
  4: "[--curve:var(--chart-4)]",
  5: "[--curve:var(--chart-5)]",
  6: "[--curve:var(--chart-6)]",
}

/** Two of them are capsules. */
const markClassName: Record<Color, string> = {
  1: "size-2.25 rounded-full",
  2: "size-[8.5px] rounded-[1.5px]",
  3: "mx-[0.5px] size-[8.5px] rotate-45 rounded-[1.5px]",
  4: "h-3 w-1.5 rounded-full",
  5: "size-2.5 rounded-full border-[2.5px]",
  6: "h-1.5 w-3 rounded-full",
}

type ChartMarkProps = {
  /** One for each curve, so that the colour is never alone. */
  mark: Color
  color: Color
  /** Its curve is hidden. */
  isOff?: boolean
  className?: string
  style?: { left: string; top: string }
}

export function ChartMark({
  mark,
  color,
  isOff,
  className,
  style,
}: ChartMarkProps) {
  return (
    <i
      aria-hidden="true"
      style={style}
      className={cn(
        "block shrink-0 border-(--curve) bg-(--curve)",
        markClassName[mark],
        mark === 5 && "bg-card",
        isOff ? "[--curve:var(--pill-empty-deep)]" : curveClassName[color],
        className
      )}
    />
  )
}
