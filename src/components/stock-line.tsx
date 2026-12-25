import { useTranslation } from "react-i18next"

import type { MySupplement } from "@/api/my-supplements"
import { Badge } from "@/components/ui/badge"
import { today } from "@/lib/dates"
import { stockAmount, stockEnd, stockLevel } from "@/lib/stock"

/** What is left of a supplement, and until when. Only its owner sees it. */
export function StockLine({ supplement }: { supplement: MySupplement }) {
  const { t, i18n } = useTranslation()
  const { runs_out_on: day } = supplement
  const now = today()

  if (day === null) {
    return (
      <>
        <span className="text-muted-foreground">{t("stock.none")}</span>
        <span className="text-right font-semibold text-accent-foreground">
          {t("stock.addPurchase")}
        </span>
      </>
    )
  }
  const level = stockLevel(supplement, now)
  const end = stockEnd({ ...supplement, runs_out_on: day }, now, i18n)
  return (
    <>
      <span className="font-semibold">
        {t("stock.left", { amount: stockAmount(supplement, i18n) })}
      </span>
      {level === "ok" ? (
        <span className="text-right text-muted-foreground">{end}</span>
      ) : (
        <Badge variant={level === "out" ? "danger" : "warning"}>{end}</Badge>
      )}
    </>
  )
}
