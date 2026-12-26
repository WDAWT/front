import { Radio } from "@base-ui/react/radio"
import { RadioGroup } from "@base-ui/react/radio-group"

import { cn } from "@/lib/utils"

/** A drawing, a name and a sentence. What it holds knows that it is in a `group`. */
export const choiceCardClassName =
  "group flex min-w-0 cursor-pointer rounded-card border border-input bg-popover text-left not-data-checked:not-data-pressed:hover:bg-muted data-checked:border-primary data-checked:bg-accent data-checked:text-accent-foreground data-checked:shadow-[inset_0_0_0_1px_var(--primary)] data-pressed:border-primary data-pressed:bg-accent data-pressed:text-accent-foreground data-pressed:shadow-[inset_0_0_0_1px_var(--primary)]"

/** One of them is chosen. */
export const ChoiceCards = RadioGroup

/** One of `ChoiceCards`. */
export function ChoiceCard({ className, ...props }: Radio.Root.Props) {
  return (
    <Radio.Root
      data-slot="choice-card"
      className={cn(choiceCardClassName, className)}
      {...props}
    />
  )
}
