import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { Meal } from "@/api/members"
import {
  dietCardClassName,
  DietCardHead,
  DietCardSupplements,
  DietCardTotals,
} from "@/components/diet-card"
import { SupplementAmounts } from "@/components/supplement-amounts"
import { mealText } from "@/lib/meal"
import { energyIfAny } from "@/lib/nutrition"
import { mealLink } from "@/lib/opened"
import { cn } from "@/lib/utils"

export function MealCard({ meal }: { meal: Meal }) {
  const { i18n } = useTranslation()
  const { foods, supplements } = meal

  return (
    <Link
      {...mealLink(meal.id)}
      className={cn(dietCardClassName, "hover:border-pill-soft")}
    >
      <DietCardHead
        name={meal.name}
        figure={energyIfAny(meal.totals, i18n)}
        text={mealText(meal, i18n)}
      />
      <DietCardTotals totals={meal.totals} />
      {supplements.length > 0 &&
        (foods.length > 0 ? (
          <DietCardSupplements
            supplements={supplements.map(({ supplement }) => supplement)}
            className="mt-auto"
          />
        ) : (
          // They are the meal: each one deserves its amount.
          <SupplementAmounts supplements={supplements} />
        ))}
    </Link>
  )
}
