import { energyParts, type Totals } from "@/lib/nutrition"
import { cn } from "@/lib/utils"

const COLOURS = { carbs: "bg-carbs", protein: "bg-protein", fat: "bg-fat" }

type EnergySplitProps = {
  totals: Totals
  /** `lg` is for a sheet, a form and the home page. */
  size?: "default" | "lg"
  /** On a grey surface, an empty one is darker. */
  isOnMuted?: boolean
}

/** One capsule, cut into the calories that carbs, protein and fat bring. */
export function EnergySplit({
  totals,
  size = "default",
  isOnMuted,
}: EnergySplitProps) {
  const parts = energyParts(totals)

  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex gap-0.5 overflow-hidden rounded-full",
        size === "lg" ? "h-3.5" : "h-2.5"
      )}
    >
      {parts.map(({ part, kcal }) => (
        <i
          key={part}
          className={cn("min-w-0.75 flex-[1_1_0]", COLOURS[part])}
          style={{ flexGrow: kcal }}
        />
      ))}
      {parts.length === 0 && (
        <i
          className={cn(
            "flex-1",
            isOnMuted ? "bg-pill-empty-deep" : "bg-pill-empty"
          )}
        />
      )}
    </span>
  )
}
