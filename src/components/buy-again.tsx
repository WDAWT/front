import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { MySupplement } from "@/api/my-supplements"
import { SupplementMini } from "@/components/supplement-mini"
import { Badge } from "@/components/ui/badge"
import { dayOf } from "@/lib/dates"
import { onMyPage, sheetLink } from "@/lib/opened"
import { stockEnd, stockLevel } from "@/lib/stock"

type BuyAgainProps = {
  supplements: (MySupplement & { runs_out_on: string })[]
  now: Date
}

export function BuyAgain({ supplements, now }: BuyAgainProps) {
  const { i18n } = useTranslation()
  const today = dayOf(now)

  return (
    <ul className="-mt-1 -mb-2">
      {supplements.map((supplement) => (
        <li
          key={supplement.id}
          className="flex min-h-13 border-t first:border-t-0"
        >
          <Link
            {...onMyPage(sheetLink(supplement.id, "stock"), "/me", "/")}
            className="flex flex-1 items-center gap-3 font-semibold"
          >
            <SupplementMini url={supplement.image_url} />
            <span className="min-w-0 flex-1 wrap-anywhere">
              {supplement.name}
            </span>
            <Badge
              variant={
                stockLevel(supplement, today) === "out" ? "danger" : "warning"
              }
              className="leading-[1.45]"
            >
              {stockEnd(supplement, today, i18n)}
            </Badge>
          </Link>
        </li>
      ))}
    </ul>
  )
}
