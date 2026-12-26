import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field"
import { MinusIcon, PlusIcon } from "lucide-react"

type NumberFieldProps = {
  value: number
  /** It can be typed letter by letter: « 1 » is on the way to « 12 ». */
  onChange: (value: number, isTyped: boolean) => void
  min: number
  max: number
  lessLabel: string
  moreLabel: string
}

const buttonClassName =
  "grid place-items-center text-muted-foreground select-none not-data-disabled:hover:bg-accent"

/** A whole number, with minus and plus. It can be typed too. */
export function NumberField({
  value,
  onChange,
  min,
  max,
  lessLabel,
  moreLabel,
}: NumberFieldProps) {
  return (
    <NumberFieldPrimitive.Root
      data-slot="number-field"
      value={value}
      min={min}
      max={max}
      // An empty field gets its number back when it loses the focus.
      onValueChange={(next, { reason }) => {
        if (next === null) return
        // What is typed is not checked before the field loses the focus.
        const allowed = Math.min(Math.max(Math.round(next), min), max)
        onChange(allowed, reason.startsWith("input-"))
      }}
      format={{ maximumFractionDigits: 0 }}
    >
      <NumberFieldPrimitive.Group className="grid h-11 grid-cols-[44px_1fr_44px] overflow-hidden rounded-lg border border-input bg-card">
        <NumberFieldPrimitive.Decrement
          aria-label={lessLabel}
          className={buttonClassName}
        >
          <MinusIcon />
        </NumberFieldPrimitive.Decrement>
        <NumberFieldPrimitive.Input className="w-full min-w-0 bg-transparent text-center font-semibold focus-visible:-outline-offset-2 pointer-coarse:text-[16px]" />
        <NumberFieldPrimitive.Increment
          aria-label={moreLabel}
          className={buttonClassName}
        >
          <PlusIcon />
        </NumberFieldPrimitive.Increment>
      </NumberFieldPrimitive.Group>
    </NumberFieldPrimitive.Root>
  )
}
