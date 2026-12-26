import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

/** A panel of a page. */
export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn(
        "min-w-0 rounded-card border bg-card p-4 md:p-5",
        className
      )}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }: ComponentProps<"h2">) {
  return (
    <h2
      data-slot="card-title"
      className={cn("mb-2.5 text-heading font-strong", className)}
      {...props}
    />
  )
}
