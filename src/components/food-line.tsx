import { useId, type ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { Line, LineName, RemoveButton } from "@/components/form-lines"
import { Input, UnitInput } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { amountOf, unitOf } from "@/lib/dose"
import { foodName } from "@/lib/foods"
import {
  foodAmount,
  foodLineValues,
  type FoodLine as Values,
} from "@/lib/meal-form"
import { energyText, valuesAmount } from "@/lib/nutrition"
import { parseAmount } from "@/lib/supplement-form"

type FoodLineProps = {
  line: Values
  /** Its field, as the form knows it. */
  quantity: ComponentProps<typeof Input>
  /** Only for a food that is counted. */
  pieceWeight?: ComponentProps<typeof Input>
  onUnitChange: (isCounted: boolean) => void
  onRemove: () => void
}

/** A food in the form of a meal: weighed, or counted with what one piece weighs under it. */
export function FoodLine({
  line,
  quantity,
  pieceWeight,
  onUnitChange,
  onRemove,
}: FoodLineProps) {
  const { t, i18n } = useTranslation()
  const weightId = useId()
  const { food, isCounted } = line
  const name = foodName(food, i18n.language)
  const values = foodLineValues(line)

  return (
    <Line className="grid-cols-[minmax(68px,76px)_minmax(96px,108px)_minmax(32px,1fr)_44px] gap-x-2 md:grid-cols-[minmax(0,1fr)_76px_108px_76px_44px]">
      <div className="col-span-3 min-w-0 md:col-span-1">
        <LineName
          text={t("meal.energyFor", {
            energy: energyText(food.nutrition.energy_kcal, i18n),
            amount: valuesAmount(food.unit, i18n),
          })}
        >
          {name}
        </LineName>
      </div>
      <Input
        aria-label={t("meal.amountOf", { name })}
        inputMode="decimal"
        autoComplete="off"
        className="pl-0 text-right tabular-nums max-md:row-start-2"
        {...quantity}
      />
      <Select
        isCompact
        aria-label={t("meal.unitOf", { name })}
        value={isCounted ? "piece" : "weight"}
        onValueChange={(unit) => onUnitChange(unit === "piece")}
      >
        <option value="weight">{unitOf(undefined, food.unit, i18n)}</option>
        <option value="piece">
          {unitOf(
            (isCounted && parseAmount(line.quantity)) || undefined,
            "piece",
            i18n
          )}
        </option>
      </Select>
      <span className="col-span-2 pr-3 text-right whitespace-nowrap text-muted-foreground tabular-nums md:col-span-1 md:pr-0">
        {values && energyText(values.energy_kcal, i18n)}
      </span>
      <RemoveButton
        aria-label={t("meal.removeItem", { name })}
        onRemove={onRemove}
        className="max-md:col-start-4 max-md:row-start-1"
      />
      {pieceWeight && (
        <div className="col-span-full flex flex-wrap items-center gap-x-2.5 gap-y-1 pr-3 text-sm md:mt-2">
          <label htmlFor={weightId}>
            {t("meal.pieceWeighs")}
            <span className="sr-only"> ({name})</span>
          </label>
          <div className="w-22">
            <UnitInput
              id={weightId}
              unit={unitOf(undefined, food.unit, i18n)}
              inputMode="decimal"
              autoComplete="off"
              className="h-9.5 pr-8 pl-1 text-right tabular-nums"
              {...pieceWeight}
            />
          </div>
          <span className="text-muted-foreground">{weightText()}</span>
        </div>
      )}
    </Line>
  )

  function weightText() {
    const amount = foodAmount(line)
    if (amount !== undefined) {
      return t("meal.piecesTotal", {
        amount: amountOf(amount, food.unit, i18n),
      })
    }
    return line.pieceWeight.trim() ? "" : t("meal.pieceHint")
  }
}
