import { Toggle } from "@base-ui/react/toggle"
import { ToggleGroup as ToggleGroupPrimitive } from "@base-ui/react/toggle-group"

import { cn } from "@/lib/utils"

type ToggleGroupProps<Value extends string> = {
  value: readonly Value[]
  onChange: (value: Value[]) => void
  /** With the whole `name` of what a short label says. */
  options: readonly { value: Value; label: string; name: string }[]
  className?: string
  "aria-labelledby": string
}

/** Several choices among a few, side by side. There is always one. */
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
      multiple
      value={value}
      // Clicking the last one chosen gives nothing: it stays.
      onValueChange={(next) => next.length > 0 && onChange(next)}
      className={cn("grid auto-cols-fr grid-flow-col", className)}
      {...props}
    >
      {options.map(({ value, label, name }) => (
        <Toggle
          key={value}
          value={value}
          aria-label={name}
          className="min-h-11 rounded-lg border border-input bg-card font-semibold select-none data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground"
        >
          {label}
        </Toggle>
      ))}
    </ToggleGroupPrimitive>
  )
}
