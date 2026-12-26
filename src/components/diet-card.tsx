import type { ReactNode } from "react"

import type { components } from "@/api/schema"
import { EnergySplit } from "@/components/energy-split"
import { Nutrients } from "@/components/nutrients"
import { SupplementMini } from "@/components/supplement-mini"
import { Skeleton } from "@/components/ui/skeleton"
import { hasEnergy, type Totals } from "@/lib/nutrition"
import { cn } from "@/lib/utils"

// What the cards of a meal, of a workout and of a day have in common.

export const dietCardClassName =
  "flex h-full flex-col gap-3 rounded-card border bg-card p-3.5"

/** What it holds, one line each. */
export const dietCardRowsClassName =
  "grid gap-1.25 text-sm leading-[1.45] text-muted-foreground tabular-nums"

type DietCardHeadProps = {
  name: string
  /** On the right: what there is to know first. */
  figure?: string
  /** Under the name, on one line. */
  text: ReactNode
}

export function DietCardHead({ name, figure, text }: DietCardHeadProps) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3.5 gap-y-0.5">
      <p className="text-name font-strong wrap-anywhere">{name}</p>
      <p className="text-base leading-[1.4] font-strong whitespace-nowrap tabular-nums">
        {figure}
      </p>
      <p className="col-span-full truncate text-sm leading-[1.45] text-muted-foreground">
        {text}
      </p>
    </div>
  )
}

/** Nothing when nothing brings calories. */
export function DietCardTotals({
  totals,
  className,
}: {
  totals: Totals
  className?: string
}) {
  if (!hasEnergy(totals)) return null
  return (
    <div className={cn("grid gap-3", className)}>
      <EnergySplit totals={totals} />
      <Nutrients totals={totals} />
    </div>
  )
}

type DietCardSupplementsProps = {
  supplements: components["schemas"]["SupplementOfMeal"][]
  /** Only for those who cannot see their pictures. */
  isNameHidden?: boolean
  className?: string
}

/** At the bottom: the pictures of the supplements, and their names. */
export function DietCardSupplements({
  supplements,
  isNameHidden,
  className,
}: DietCardSupplementsProps) {
  return (
    <div
      className={cn(
        "relative flex min-h-10.75 items-center gap-2.5 border-t pt-2.5 text-sm text-muted-foreground",
        className
      )}
    >
      <span className="flex max-w-full shrink-0 flex-wrap gap-1">
        {supplements.slice(0, MOST_PICTURES).map(({ id, image_url }) => (
          <SupplementMini key={id} url={image_url} size="sm" />
        ))}
      </span>
      <span className={isNameHidden ? "sr-only" : "min-w-0 truncate"}>
        {supplements.map(({ name }) => name).join(", ")}
      </span>
    </div>
  )
}

const MOST_PICTURES = 10

export function DietCardSkeleton() {
  return (
    <div className={dietCardClassName}>
      <Skeleton className="h-5 w-3/5" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="mt-1.5 h-2.5 w-full rounded-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  )
}
