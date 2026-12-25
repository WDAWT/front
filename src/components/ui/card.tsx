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

export function CardTitle(props: Omit<ComponentProps<"h3">, "className">) {
  return (
    <h3
      data-slot="card-title"
      className="mb-2.5 text-heading font-strong"
      {...props}
    />
  )
}
