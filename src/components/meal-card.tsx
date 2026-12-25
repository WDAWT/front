import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { Meal } from "@/api/members"
import {
  dietCardClassName,
  DietCardHead,
  DietCardSupplements,
  DietCardTotals,
} from "@/components/diet-card"
import { SupplementMini } from "@/components/supplement-mini"
import { amountOf } from "@/lib/dose"
import { mealText } from "@/lib/meal"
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
        totals={meal.totals}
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

function SupplementAmounts({ supplements }: Pick<Meal, "supplements">) {
  const { i18n } = useTranslation()

  return (
    <ul className="grid gap-2.5">
      {supplements.map(({ quantity, supplement }) => (
        <li
          key={supplement.id}
          className="flex min-w-0 items-center gap-2.5 text-sm leading-[1.4]"
        >
          <SupplementMini url={supplement.image_url} />
          <div>
            <p className="font-semibold wrap-anywhere">{supplement.name}</p>
            <p className="text-muted-foreground">
              {amountOf(quantity, supplement.dose_unit, i18n)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
