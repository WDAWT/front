import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import type { Meal } from "@/api/members"
import { DietSheet } from "@/components/diet-sheet"
import {
  NumberCell,
  NumberHead,
  NutritionCells,
  NutritionHeads,
} from "@/components/nutrition-table"
import { SupplementMini } from "@/components/supplement-mini"
import type { SheetBack } from "@/components/ui/sheet"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import { amountOf } from "@/lib/dose"
import { foodName } from "@/lib/foods"
import { foodWeight, mealText } from "@/lib/meal"
import { foodValues, gramsText, supplementValues } from "@/lib/nutrition"
import { cn } from "@/lib/utils"

type MealSheetProps = {
  isOpen: boolean
  /** Still there while the sheet closes. */
  meal?: Meal
  back?: SheetBack
  onClose: (reason: string) => void
  /** At the bottom, for its owner or an admin. */
  buttons?: ReactNode
}

export function MealSheet({
  isOpen,
  meal,
  back,
  onClose,
  buttons,
}: MealSheetProps) {
  const { t, i18n } = useTranslation()

  return (
    <DietSheet
      isOpen={isOpen}
      onClose={onClose}
      item={meal}
      back={back}
      text={
        meal && meal.foods.length > 0
          ? t("meal.foodWeight", {
              amount: gramsText(foodWeight(meal), i18n),
            })
          : undefined
      }
      buttons={buttons}
    >
      {meal && (
        <>
          {meal.foods.length > 0 && <Foods foods={meal.foods} />}
          {meal.supplements.length > 0 && (
            <Supplements supplements={meal.supplements} />
          )}
          {meal.foods.length + meal.supplements.length === 0 && (
            <p className="text-muted-foreground">{mealText(meal, i18n)}</p>
          )}
          {meal.foods.some(({ food }) => food.owner_id === null) && (
            <p className="text-hint leading-normal text-muted-foreground">
              {t("nutrition.source")}
            </p>
          )}
        </>
      )}
    </DietSheet>
  )
}

function Foods({ foods }: Pick<Meal, "foods">) {
  const { t, i18n } = useTranslation()

  return (
    <Table>
      <thead>
        <tr>
          <TableHead className="w-[36%]">{t("meal.foods")}</TableHead>
          <NumberHead className="w-[11%]">{t("stock.quantity")}</NumberHead>
          <NutritionHeads className="w-[11%]" lastClassName="w-[10%]" />
        </tr>
      </thead>
      <TableBody>
        {foods.map(({ quantity, pieces, food }) => (
          <tr key={food.id}>
            <th scope="row" className={nameClassName}>
              {foodName(food, i18n.language)}
            </th>
            <NumberCell>
              {pieces !== null && (
                <span className="block leading-[1.4]">
                  {amountOf(pieces, "piece", i18n)}
                </span>
              )}
              <span
                className={cn(
                  pieces !== null &&
                    "block text-hint leading-[1.4] text-muted-foreground"
                )}
              >
                {amountOf(quantity, food.unit, i18n)}
              </span>
            </NumberCell>
            <NutritionCells values={foodValues(food.nutrition, quantity)} />
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}

function Supplements({ supplements }: Pick<Meal, "supplements">) {
  const { t, i18n } = useTranslation()
  const isEmpty = supplements.every(
    ({ supplement }) => supplement.nutrition === null
  )

  return (
    <Table>
      <thead>
        <tr>
          <TableHead className="w-[36%]">{t("meal.supplements")}</TableHead>
          <NumberHead className="w-[11%]">{t("stock.quantity")}</NumberHead>
          <NutritionHeads
            className="w-[11%]"
            lastClassName="w-[10%]"
            isEmpty={isEmpty}
          />
        </tr>
      </thead>
      <TableBody>
        {supplements.map(({ quantity, supplement }) => (
          <tr key={supplement.id}>
            <th scope="row" className={nameClassName}>
              <span className="flex items-center gap-3">
                <SupplementMini url={supplement.image_url} />
                {supplement.name}
              </span>
            </th>
            <NumberCell>
              {amountOf(quantity, supplement.dose_unit, i18n)}
            </NumberCell>
            <NutritionCells
              isEmpty={isEmpty}
              values={
                supplement.nutrition &&
                supplementValues(
                  supplement.nutrition,
                  supplement.dose_unit,
                  quantity
                )
              }
            />
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}

const nameClassName = "py-2 pr-2.5 leading-[1.4] wrap-anywhere"
