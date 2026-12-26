import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

const badgeVariants = cva("shrink-0 rounded-full px-2.25 font-semibold", {
  variants: {
    variant: {
      default: "bg-accent py-px text-xs leading-5.5 text-accent-foreground",
      muted: "bg-muted py-px text-xs leading-5.5 text-muted-foreground",
      warning: "bg-warning py-0.5 text-sm text-warning-foreground",
      danger: "bg-danger py-0.5 text-sm text-danger-foreground",
    },
  },
  defaultVariants: { variant: "default" },
})

type BadgeProps = ComponentProps<"span"> & VariantProps<typeof badgeVariants>

export function Badge({ variant, className, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}
