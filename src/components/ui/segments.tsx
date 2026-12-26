import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"

import { cn } from "@/lib/utils"

export const segmentsClassName =
  "inline-flex gap-0.5 rounded-lg bg-muted p-0.75"

export const segmentClassName =
  "inline-flex min-h-9.5 min-w-10.5 cursor-pointer items-center justify-center gap-1.75 rounded-md px-3 text-sm font-semibold text-muted-foreground select-none focus-visible:-outline-offset-2 data-checked:bg-segment data-checked:text-foreground data-checked:shadow-[0_1px_2px_rgb(0_0_0/0.12)] [&_svg]:size-4"

/** One choice among a few, side by side, on a grey bar. It applies at once. */
export function Segments<Value extends string>({
  className,
  ...props
}: RadioGroup.Props<Value>) {
  return (
    <RadioGroup
      data-slot="segments"
      // The smallest phones do not have the width for three choices.
      className={cn(segmentsClassName, "flex-wrap", className)}
      {...props}
    />
  )
}

export function Segment({ className, ...props }: Radio.Root.Props) {
  return (
    <Radio.Root
      data-slot="segment"
      // In a drawer, which would take the click for the beginning of a swipe.
      data-base-ui-swipe-ignore=""
      className={cn(segmentClassName, className)}
      {...props}
    />
  )
}
