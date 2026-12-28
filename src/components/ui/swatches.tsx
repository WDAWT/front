import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"

import { cn } from "@/lib/utils"

/** One colour among a few, side by side. */
export function Swatches({ className, ...props }: RadioGroup.Props<string>) {
  return (
    <RadioGroup
      data-slot="swatches"
      className={cn("flex", className)}
      {...props}
    />
  )
}

/** A capsule. Its colour is the one of `--curve`. */
export function Swatch({ className, ...props }: Radio.Root.Props) {
  return (
    <Radio.Root
      data-slot="swatch"
      className={cn(
        "grid h-10 w-6.75 cursor-pointer place-items-center rounded-md before:h-5.5 before:w-2.5 before:rounded-full before:bg-(--curve) md:w-7.5 data-checked:before:shadow-[0_0_0_2px_var(--card),0_0_0_4px_var(--foreground)]",
        className
      )}
      {...props}
    />
  )
}
