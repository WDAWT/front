import { useTranslation } from "react-i18next"

import { Nutrients } from "@/components/nutrients"
import { energyText, type Totals } from "@/lib/nutrition"

/** At the bottom of a form: it follows what is typed. */
export function FormTotal({ totals }: { totals: Totals }) {
  const { i18n } = useTranslation()

  return (
    <div
      aria-live="polite"
      className="grid shrink-0 items-center gap-1.5 border-t bg-muted px-4.5 py-3 md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-7 md:px-7 md:py-3.5"
    >
      <b className="text-xl leading-[1.3] font-bold tracking-[-0.015em] whitespace-nowrap tabular-nums">
        {energyText(totals.energy_kcal, i18n)}
      </b>
      <Nutrients totals={totals} layout="line" />
    </div>
  )
}
