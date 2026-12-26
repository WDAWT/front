import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { EnergySplit } from "@/components/energy-split"
import { Nutrients } from "@/components/nutrients"
import { DialogFooter, DialogTitle } from "@/components/ui/dialog"
import { Sheet } from "@/components/ui/sheet"
import { energyText, hasEnergy, type Totals } from "@/lib/nutrition"

type DietSheetProps = {
  isOpen: boolean
  onClose: (reason: string) => void
  /** Still there while the sheet closes. */
  item?: { name: string; description: string | null; totals: Totals }
  /** Under the energy. */
  text?: string
  /** At the bottom, for its owner or an admin. */
  buttons?: ReactNode
  /** After the figures. */
  children?: ReactNode
  /** What opens above it. */
  above?: ReactNode
}

/** What the sheet of a meal and the one of a day have in common. */
export function DietSheet({
  isOpen,
  onClose,
  item,
  text,
  buttons,
  children,
  above,
}: DietSheetProps) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose}>
      {item && (
        <>
          <div className="grid min-h-0 content-start gap-5 overflow-y-auto px-4.5 pt-5.5 pb-5 *:min-w-0 md:gap-6 md:px-7 md:pt-7 md:pb-6.5">
            <div className="pr-12 wrap-anywhere">
              <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
                {item.name}
              </DialogTitle>
              {item.description && (
                <p className="mt-1.5 max-w-[68ch] whitespace-pre-line text-muted-foreground">
                  {item.description}
                </p>
              )}
            </div>
            {hasEnergy(item.totals) && (
              <Band totals={item.totals} text={text} />
            )}
            {children}
          </div>
          {buttons && (
            // Up to three share the width of a phone.
            <DialogFooter className="max-md:gap-2 max-md:px-3.5 max-md:*:px-2 max-md:[&>:not(:only-child)_svg]:hidden">
              {buttons}
            </DialogFooter>
          )}
          {above}
        </>
      )}
    </Sheet>
  )
}

function Band({ totals, text }: { totals: Totals; text?: string }) {
  return (
    <div className="grid items-center gap-3 rounded-tile bg-muted p-4 md:grid-cols-[auto_minmax(0,1fr)] md:gap-x-8 md:px-5 md:py-4.5">
      <p className="flex items-baseline gap-2 md:block">
        <EnergyTotal totals={totals} />
        <span className="text-sm text-muted-foreground">{text}</span>
      </p>
      <div className="grid gap-2.5">
        <EnergySplit totals={totals} size="lg" isOnMuted />
        <Nutrients totals={totals} />
      </div>
    </div>
  )
}

/** The largest figure: the energy of a meal, of a day, or of the home page. */
export function EnergyTotal({ totals }: { totals: Totals }) {
  const { i18n } = useTranslation()

  return (
    <b className="block text-[26px] leading-[1.2] font-bold tracking-[-0.02em] whitespace-nowrap tabular-nums">
      {energyText(totals.energy_kcal, i18n)}
    </b>
  )
}
