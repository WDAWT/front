import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** The place of what is loading. It does not blink: nothing moves by itself on this site. */
export function Skeleton({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="skeleton"
      className={cn("block rounded-md bg-muted", className)}
      {...props}
    />
  )
}
