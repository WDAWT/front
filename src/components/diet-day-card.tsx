import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, type LinkProps } from "react-router"

import type { DietDay } from "@/api/members"
import {
  dietCardClassName,
  DietCardHead,
  dietCardRowsClassName,
  DietCardSupplements,
  DietCardTotals,
} from "@/components/diet-card"
import { HoursRack } from "@/components/hours-rack"
import { daySummary, supplementsOf } from "@/lib/diet-day"
import { energyFigure, energyIfAny, hasEnergy } from "@/lib/nutrition"
import { dayLink } from "@/lib/opened"
import { timeText } from "@/lib/times"
import { cn } from "@/lib/utils"

const MOST_ROWS = 6

type DietDayCardProps = {
  day: DietDay
  /** Where it leads, when it is not above this page. */
  link?: LinkProps
  /** Above its name: whose day it is. */
  owner?: ReactNode
  rackClassName?: string
}

export function DietDayCard({
  day,
  link = dayLink(day.id),
  owner,
  rackClassName,
}: DietDayCardProps) {
  const { t, i18n } = useTranslation()
  const { meals, totals } = day
  const supplements = supplementsOf(meals)
  const others = meals.length - MOST_ROWS

  return (
    <Link {...link} className={cn(dietCardClassName, "hover:border-pill-soft")}>
      {owner}
      <DietCardHead
        name={day.name}
        figure={energyIfAny(totals, i18n)}
        text={daySummary(day, i18n)}
      />
      <HoursRack
        times={meals.map(({ time }) => time)}
        className={rackClassName}
      />
      {meals.length > 0 && (
        <ul className={dietCardRowsClassName}>
          {meals.slice(0, MOST_ROWS).map(({ time, meal }) => (
            <li
              key={`${time} ${meal.id}`}
              className={cn(
                "grid gap-2.5",
                i18n.language === "en"
                  ? "grid-cols-[60px_minmax(0,1fr)_auto]"
                  : "grid-cols-[40px_minmax(0,1fr)_auto]"
              )}
            >
              <span>{timeText(time, i18n.language)}</span>
              <span className="truncate text-foreground">{meal.name}</span>
              <span>
                {hasEnergy(meal.totals) &&
                  energyFigure(meal.totals.energy_kcal, i18n)}
              </span>
            </li>
          ))}
          {others > 0 && <li>{t("day.more", { count: others })}</li>}
        </ul>
      )}
      <DietCardTotals totals={totals} className="mt-auto" />
      {supplements.length > 0 && (
        <DietCardSupplements
          supplements={supplements}
          isNameHidden
          className={cn(!hasEnergy(totals) && "mt-auto")}
        />
      )}
    </Link>
  )
}
