import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { HealthEntry } from "@/api/health"
import { dietCardClassName } from "@/components/diet-card"
import { HealthScores } from "@/components/health-scores"
import { Skeleton } from "@/components/ui/skeleton"
import { entryCardId, entryName, sorenessLine, summaryText } from "@/lib/health"
import { entryLink } from "@/lib/opened"
import { cn } from "@/lib/utils"

type HealthCardProps = {
  entry: HealthEntry
  /** The day in Paris. */
  today: string
}

export function HealthCard({ entry, today }: HealthCardProps) {
  const { i18n } = useTranslation()
  const soreness = sorenessLine(entry, i18n)

  return (
    <Link
      id={entryCardId(entry.id)}
      {...entryLink(entry.id)}
      className={cn(dietCardClassName, "hover:border-pill-soft")}
    >
      <div className="grid gap-0.5">
        <p className="text-name font-strong">{entryName(entry, i18n, today)}</p>
        <p className="truncate text-sm leading-[1.45] text-muted-foreground">
          {summaryText(entry, i18n)}
        </p>
      </div>
      <HealthScores entry={entry} />
      {(soreness || entry.notes) && (
        <div className="mt-auto grid gap-0.5 border-t pt-2.5 text-sm leading-[1.45]">
          {soreness && <p className="truncate">{soreness}</p>}
          {entry.notes && (
            <p className="line-clamp-2 wrap-anywhere text-muted-foreground">
              {entry.notes}
            </p>
          )}
        </div>
      )}
    </Link>
  )
}

export function HealthCardSkeleton() {
  return (
    <div className={dietCardClassName}>
      <Skeleton className="h-5 w-3/5" />
      <Skeleton className="h-4 w-2/5" />
      {[0, 1, 2, 3, 4].map((index) => (
        <Skeleton key={index} className="h-4.5 w-full" />
      ))}
    </div>
  )
}
