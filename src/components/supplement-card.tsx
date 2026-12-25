import { PlusIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { Supplement } from "@/api/members"
import { SupplementPhoto } from "@/components/supplement-photo"
import { Skeleton } from "@/components/ui/skeleton"
import { WeekRack } from "@/components/week-rack"
import { doseAmount, shortDoseFrequency } from "@/lib/dose"
import { ADD_LINK, sheetLink, type SheetTab } from "@/lib/opened"
import { cn } from "@/lib/utils"

const cardClassName =
  "grid h-full grid-cols-[72px_minmax(0,1fr)] gap-x-3.5 rounded-card border bg-card p-3.5 md:grid-cols-[84px_minmax(0,1fr)]"

type SupplementCardProps = {
  supplement: Supplement
  /** What is left of it, for its owner. The others see when it is taken. */
  stock?: ReactNode
  /** The part of the sheet that it opens. */
  tab?: SheetTab
}

export function SupplementCard({
  supplement,
  stock,
  tab,
}: SupplementCardProps) {
  const { i18n } = useTranslation()

  return (
    <Link
      {...sheetLink(supplement.id, tab)}
      className={cn(cardClassName, "hover:border-pill-soft")}
    >
      <SupplementPhoto
        url={supplement.image_url}
        className="aspect-square w-full self-start rounded-photo"
        iconClassName="size-7.5 stroke-[1.3]"
      />
      <div className="flex flex-col gap-2.5">
        <div>
          <p className="text-name font-strong wrap-anywhere">
            {supplement.name}
          </p>
          {supplement.strength && (
            <p className="truncate text-sm leading-[1.45] text-muted-foreground max-md:text-[13.5px]">
              {supplement.strength}
            </p>
          )}
        </div>
        <div className="flex items-center gap-3.25">
          <WeekRack
            daysPerWeek={supplement.days_per_week}
            intakesPerDay={supplement.intakes_per_day}
          />
          <p className="text-sm leading-[1.4] text-muted-foreground">
            <b className="block font-strong text-foreground">
              {doseAmount(supplement, i18n)}
            </b>
            {shortDoseFrequency(supplement, i18n)}
          </p>
        </div>
        {stock && (
          <div className="mt-auto flex min-h-8.5 flex-wrap items-center justify-between gap-x-2 gap-y-0.5 border-t pt-2.5 text-sm md:min-h-10.25">
            {stock}
          </div>
        )}
        {!stock && supplement.timing && (
          <p className="mt-auto border-t pt-2.5 text-sm text-muted-foreground max-md:min-h-8.5">
            {supplement.timing}
          </p>
        )}
      </div>
    </Link>
  )
}

/** The first card of your own profile: it opens the form. */
export function AddCard() {
  const { t } = useTranslation()

  return (
    <Link
      {...ADD_LINK}
      className="flex h-full min-h-37.5 items-center justify-center gap-3.5 rounded-card border-[1.5px] border-dashed border-input p-3.5 font-semibold text-accent-foreground hover:border-pill-soft"
    >
      <span className="grid size-11 place-items-center rounded-full bg-accent">
        <PlusIcon className="size-6.5" />
      </span>
      {t("form.addTitle")}
    </Link>
  )
}

export function SupplementCardSkeleton() {
  return (
    <div className={cardClassName}>
      <Skeleton className="aspect-square w-full self-start rounded-photo" />
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="mt-1.5 h-7 w-1/2" />
      </div>
    </div>
  )
}
