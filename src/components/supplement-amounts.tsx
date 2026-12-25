import { useTranslation } from "react-i18next"

import type { Meal } from "@/api/members"
import { SupplementMini } from "@/components/supplement-mini"
import { amountOf } from "@/lib/dose"

/** What to take with a meal, one line each. */
export function SupplementAmounts({ supplements }: Pick<Meal, "supplements">) {
  const { i18n } = useTranslation()

  return (
    <ul className="grid content-start gap-2.5">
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
