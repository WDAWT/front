import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

export function Badge({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "shrink-0 rounded-full bg-accent px-2.25 py-px text-xs leading-5.5 font-semibold text-accent-foreground",
        className
      )}
      {...props}
    />
  )
}
