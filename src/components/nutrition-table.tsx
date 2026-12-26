import type { ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { TableHead } from "@/components/ui/table"
import {
  atLeast,
  energyFigure,
  gramsFigure,
  NUTRIENTS,
  type Nutrition,
  type Totals,
} from "@/lib/nutrition"
import { cn } from "@/lib/utils"

/** Figures line up on the right. */
const numberClassName = "text-right whitespace-nowrap"
/** A phone has only room for the name, one more column and the energy. */
const wideClassName = "max-md:hidden"

export function NumberHead({
  className,
  ...props
}: ComponentProps<typeof TableHead>) {
  return (
    <TableHead
      className={cn(numberClassName, "pl-2.5", className)}
      {...props}
    />
  )
}

export function NumberCell({ className, ...props }: ComponentProps<"td">) {
  return <td className={cn(numberClassName, className)} {...props} />
}

type NutritionHeadsProps = {
  /** The width of the energy, of the carbs and of the protein. */
  className: string
  /** The one of the fibre and of the fat. */
  lastClassName: string
  /** Nothing has values: the columns only keep the others in their place. */
  isEmpty?: boolean
}

export function NutritionHeads({
  className,
  lastClassName,
  isEmpty,
}: NutritionHeadsProps) {
  const { t } = useTranslation()

  if (isEmpty) {
    const widths = [
      className,
      className,
      className,
      lastClassName,
      lastClassName,
    ]
    return widths.map((width, index) => (
      <td key={index} className={cn("border-b", wideClassName, width)} />
    ))
  }

  return (
    <>
      <NumberHead className={className}>{t("nutrition.energy")}</NumberHead>
      {NUTRIENTS.map((nutrient, index) => (
        <NumberHead
          key={nutrient}
          className={cn(wideClassName, index < 2 ? className : lastClassName)}
        >
          {t(`nutrition.${nutrient}`)}
        </NumberHead>
      ))}
    </>
  )
}

type NutritionCellsProps = {
  /** The cells are empty without them. */
  values: Nutrition | Totals | null
  /** Like in `NutritionHeads`. */
  isEmpty?: boolean
}

export function NutritionCells({ values, isEmpty }: NutritionCellsProps) {
  const { i18n } = useTranslation()

  if (!values) {
    return (
      <>
        <td className={cn(isEmpty && wideClassName)} />
        <td colSpan={NUTRIENTS.length} className={wideClassName} />
      </>
    )
  }
  const isFiberUnknown =
    "has_unknown_fiber" in values && values.has_unknown_fiber
  return (
    <>
      <NumberCell>
        <b className="font-strong">{energyFigure(values.energy_kcal, i18n)}</b>
      </NumberCell>
      {NUTRIENTS.map((nutrient) => (
        <NumberCell key={nutrient} className={wideClassName}>
          {atLeast(
            gramsFigure(values[nutrient], i18n),
            nutrient === "fiber" && isFiberUnknown,
            i18n
          )}
        </NumberCell>
      ))}
    </>
  )
}
