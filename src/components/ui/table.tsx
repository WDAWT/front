import type { ComponentProps } from "react"

import { cn } from "@/lib/utils"

export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <table
      data-slot="table"
      className={cn(
        "w-full border-separate border-spacing-0 text-left tabular-nums",
        className
      )}
      {...props}
    />
  )
}

export function TableHead({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      data-slot="table-head"
      className={cn(
        "border-b pb-2 text-sm font-medium text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

export function TableBody({ className, ...props }: ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn(
        "*:last:*:border-b-0 [&_td,&_th]:h-12 [&_td,&_th]:border-b [&_td,&_th]:font-normal",
        className
      )}
      {...props}
    />
  )
}
