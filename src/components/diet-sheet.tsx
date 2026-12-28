import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { EnergySplit } from "@/components/energy-split"
import { Nutrients } from "@/components/nutrients"
import { DialogTitle } from "@/components/ui/dialog"
import { Figure } from "@/components/ui/figure"
import {
  Sheet,
  SheetBody,
  SheetFooter,
  SheetHead,
  type SheetBack,
} from "@/components/ui/sheet"
import { energyText, hasEnergy, type Totals } from "@/lib/nutrition"

type DietSheetProps = {
  isOpen: boolean
  onClose: (reason: string) => void
  /** Still there while the sheet closes. */
  item?: { name: string; description: string | null; totals: Totals }
  /** After its name. */
  chip?: ReactNode
  back?: SheetBack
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
  chip,
  back,
  text,
  buttons,
  children,
  above,
}: DietSheetProps) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose}>
      {item && (
        <>
          <SheetBody>
            <DietSheetHead item={item} chip={chip} back={back} />
            {hasEnergy(item.totals) && (
              <Band totals={item.totals} text={text} />
            )}
            {children}
          </SheetBody>
          {buttons && <SheetFooter>{buttons}</SheetFooter>}
          {above}
        </>
      )}
    </Sheet>
  )
}

type DietSheetHeadProps = {
  item: { name: string; description: string | null }
  chip?: ReactNode
  back?: SheetBack
}

export function DietSheetHead({ item, chip, back }: DietSheetHeadProps) {
  return (
    <SheetHead back={back}>
      <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
        {item.name}
        {chip}
      </DialogTitle>
      {item.description && (
        <p className="mt-1.5 max-w-[68ch] whitespace-pre-line text-muted-foreground">
          {item.description}
        </p>
      )}
    </SheetHead>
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

/** The energy of a meal, of a day, or of the home page. */
export function EnergyTotal({ totals }: { totals: Totals }) {
  const { i18n } = useTranslation()

  return <Figure>{energyText(totals.energy_kcal, i18n)}</Figure>
}
