import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/** For a `Radio` that looks the same. */
export const choiceCardClassName =
  "group flex min-w-0 cursor-pointer rounded-card bg-popover text-left hover:bg-muted data-checked:border-primary data-checked:bg-accent data-checked:text-accent-foreground data-checked:shadow-[inset_0_0_0_1px_var(--primary)] data-pressed:border-primary data-pressed:bg-accent data-pressed:text-accent-foreground data-pressed:shadow-[inset_0_0_0_1px_var(--primary)]"

const toggleVariants = cva("border border-input", {
  variants: {
    variant: {
      /** A word, among others. */
      chip: "min-h-9 rounded-full px-3.5 text-sm font-semibold not-data-pressed:hover:bg-muted data-pressed:border-transparent data-pressed:bg-accent data-pressed:text-accent-foreground",
      /** A few lines, in a row of the same width. What it holds knows that it is in a `group`. */
      tile: "group grid justify-items-center gap-px rounded-lg pt-2 pb-2.25 text-hint leading-[1.4] text-muted-foreground data-pressed:border-primary data-pressed:bg-accent data-pressed:text-accent-foreground data-pressed:shadow-[inset_0_0_0_1px_var(--primary)] md:px-1",
      /** A drawing, a name and a sentence. It is in a `group` too. */
      card: choiceCardClassName,
    },
  },
})

type ToggleProps = TogglePrimitive.Props &
  Required<Pick<VariantProps<typeof toggleVariants>, "variant">>

/** A button that stays pressed. */
export function Toggle({ variant, className, ...props }: ToggleProps) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant }), className)}
      {...props}
    />
  )
}
