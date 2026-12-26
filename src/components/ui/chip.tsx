import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

const chipVariants = cva(
  "inline-flex shrink-0 items-center gap-1.25 rounded-full border border-transparent py-px pr-2.5 pl-2 text-hint leading-5.5 font-semibold whitespace-nowrap [&_svg]:size-3.5 [&_svg]:shrink-0 [&_svg]:stroke-[2.1]",
  {
    variants: {
      variant: {
        default: "bg-accent text-accent-foreground",
        muted: "bg-muted text-muted-foreground",
        warning: "bg-warning text-warning-foreground",
        outline: "border-input text-muted-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

type ChipProps = ComponentProps<"span"> & VariantProps<typeof chipVariants>

/** Where something is, with an icon and a word. */
export function Chip({ variant, className, ...props }: ChipProps) {
  return (
    <span
      data-slot="chip"
      className={cn(chipVariants({ variant }), className)}
      {...props}
    />
  )
}
