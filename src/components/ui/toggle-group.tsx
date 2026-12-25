import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"

import { cn } from "@/lib/utils"

type ToggleGroupProps<Value extends string> = {
  value: Value
  onChange: (value: Value) => void
  options: readonly Value[]
  className?: string
  "aria-labelledby": string
}

/** One choice among a few, side by side. There is always one. */
export function ToggleGroup<Value extends string>({
  value,
  onChange,
  options,
  className,
  ...props
}: ToggleGroupProps<Value>) {
  return (
    <ToggleGroupPrimitive
      data-slot="toggle-group"
      value={[value]}
      // Clicking the one already chosen gives nothing: it stays.
      onValueChange={([next]) => next !== undefined && onChange(next)}
      className={cn("grid auto-cols-fr grid-flow-col", className)}
      {...props}
    >
      {options.map((option) => (
        <Toggle
          key={option}
          value={option}
          className="min-h-11 rounded-lg border border-input bg-card font-semibold select-none data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground"
        >
          {option}
        </Toggle>
      ))}
    </ToggleGroupPrimitive>
  )
}
