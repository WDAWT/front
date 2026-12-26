import { DumbbellIcon, UtensilsIcon } from "lucide-react"
import { useId } from "react"
import { useTranslation } from "react-i18next"

import { ChoiceCard, ChoiceCards } from "@/components/ui/choice-card"
import {
  DAY_KINDS,
  holdsMeals,
  holdsWorkout,
  type DayKind,
} from "@/lib/diet-day"

type DayKindChoiceProps = {
  kind: DayKind
  onChange: (kind: DayKind) => void
}

/** What a day holds decides the rest of its form. */
export function DayKindChoice({ kind, onChange }: DayKindChoiceProps) {
  const { t } = useTranslation()
  const id = useId()

  return (
    <div className="grid gap-2.5">
      <span id={id} className="text-sm font-semibold">
        {t("day.kind")}
      </span>
      <ChoiceCards
        aria-labelledby={id}
        value={kind}
        onValueChange={onChange}
        className="grid gap-2 md:grid-cols-3 md:gap-2.5"
      >
        {DAY_KINDS.map((name) => (
          <ChoiceCard
            key={name}
            value={name}
            className="items-center gap-3.5 px-3.5 py-2.5 md:flex-col md:items-stretch md:gap-2 md:py-3"
          >
            <span className="flex gap-1.5 text-muted-foreground group-data-checked:text-inherit max-md:w-10.5 max-md:justify-center">
              {holdsMeals(name) && <UtensilsIcon />}
              {holdsWorkout(name) && <DumbbellIcon />}
            </span>
            <span>
              <b className="block text-base leading-[1.4] font-strong">
                {t(`day.${name}`)}
              </b>
              <span className="block text-sm leading-[1.45] text-muted-foreground group-data-checked:text-inherit">
                {t(`day.${name}_hint`)}
              </span>
            </span>
          </ChoiceCard>
        ))}
      </ChoiceCards>
    </div>
  )
}
