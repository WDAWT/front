import { NumberField as NumberFieldPrimitive } from "@base-ui/react/number-field"
import { MinusIcon, PlusIcon } from "lucide-react"

type NumberFieldProps = {
  value: number
  onChange: (value: number) => void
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
  lessLabel,
  moreLabel,
  ...props
}: NumberFieldProps) {
  return (
    <NumberFieldPrimitive.Root
      data-slot="number-field"
      value={value}
      // An empty field gets its number back when it loses the focus.
      onValueChange={(next) => next !== null && onChange(next)}
      format={{ maximumFractionDigits: 0 }}
      {...props}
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
