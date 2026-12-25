import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { DietDay } from "@/api/members"
import { SupplementAmounts } from "@/components/supplement-amounts"
import { Badge } from "@/components/ui/badge"
import { nextMeal } from "@/lib/diet-day"
import { mealText } from "@/lib/meal"
import { energyText, hasEnergy } from "@/lib/nutrition"
import { mealLink, onMyPage } from "@/lib/opened"
import { clockOf, timeText } from "@/lib/times"
import { cn } from "@/lib/utils"

/** The meals of one of your days, on the home page. */
export function DayMeals({ day, now }: { day: DietDay; now: Date }) {
  const { t, i18n } = useTranslation()
  const next = nextMeal(day.meals, clockOf(now))

  if (day.meals.length === 0) {
    return (
      <p className="mt-3 text-muted-foreground">
        {t("day.summary", { count: 0 })}
      </p>
    )
  }
  return (
    <ul className="mt-3">
      {day.meals.map((slot) => {
        const { time, meal } = slot
        return (
          <li key={`${time} ${meal.id}`} className="border-t last:*:pb-0">
            <Link
              {...onMyPage(mealLink(meal.id), "/me/meals", "/")}
              className={cn(
                "group grid gap-x-3 gap-y-2.5 py-3.5 md:gap-x-4.5 md:gap-y-0",
                i18n.language === "en"
                  ? "grid-cols-[70px_minmax(0,1fr)_auto] md:grid-cols-[70px_minmax(0,5fr)_minmax(0,4fr)_72px]"
                  : "grid-cols-[44px_minmax(0,1fr)_auto] md:grid-cols-[44px_minmax(0,5fr)_minmax(0,4fr)_72px]"
              )}
            >
              <span className="font-strong tabular-nums">
                {timeText(time, i18n.language)}
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-x-2.25">
                  <span className="font-strong wrap-anywhere underline-offset-3 group-hover:underline">
                    {meal.name}
                  </span>
                  {slot === next && <Badge>{t("home.next")}</Badge>}
                </span>
                <span className="block text-sm leading-[1.45] wrap-anywhere text-muted-foreground">
                  {mealText(meal, i18n)}
                </span>
              </span>
              {meal.supplements.length > 0 && (
                <span className="col-span-2 col-start-2 row-start-2 md:col-span-1 md:col-start-3 md:row-start-1">
                  <SupplementAmounts supplements={meal.supplements} />
                </span>
              )}
              <span className="col-start-3 row-start-1 text-right whitespace-nowrap text-muted-foreground tabular-nums md:col-start-4">
                {hasEnergy(meal.totals) &&
                  energyText(meal.totals.energy_kcal, i18n)}
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
