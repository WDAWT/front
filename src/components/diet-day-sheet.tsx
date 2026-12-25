import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { DietDay } from "@/api/members"
import { DietSheet } from "@/components/diet-sheet"
import { LargeHoursRack } from "@/components/hours-rack"
import { NutritionCells, NutritionHeads } from "@/components/nutrition-table"
import { SupplementMini } from "@/components/supplement-mini"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import { amountOf } from "@/lib/dose"
import { mealText } from "@/lib/meal"
import { hasEnergy } from "@/lib/nutrition"
import { mealOfDayLink } from "@/lib/opened"
import { timeText } from "@/lib/times"
import { cn } from "@/lib/utils"

type DietDaySheetProps = {
  isOpen: boolean
  /** Still there while the sheet closes. */
  day?: DietDay
  onClose: (reason: string) => void
  /** At the bottom, for its owner or an admin. */
  buttons?: ReactNode
  /** One of its meals, above it. */
  children?: ReactNode
}

export function DietDaySheet({
  isOpen,
  day,
  onClose,
  buttons,
  children,
}: DietDaySheetProps) {
  const { t } = useTranslation()

  return (
    <DietSheet
      isOpen={isOpen}
      onClose={onClose}
      item={day}
      text={day && t("members.meals", { count: day.meals.length })}
      buttons={buttons}
      above={children}
    >
      {day && (
        <>
          <LargeHoursRack times={day.meals.map(({ time }) => time)} />
          {day.meals.length > 0 ? (
            <Meals day={day} />
          ) : (
            <p className="text-muted-foreground">
              {t("day.summary", { count: 0 })}
            </p>
          )}
        </>
      )}
    </DietSheet>
  )
}

function Meals({ day }: { day: DietDay }) {
  const { t, i18n } = useTranslation()

  return (
    // On a phone, the names take what the two other columns leave.
    <Table className="max-md:table-fixed">
      <thead>
        <tr>
          <TableHead
            className={cn(
              "w-[10%]",
              // English times are longer.
              i18n.language === "en" ? "max-md:w-19" : "max-md:w-[55.65px]"
            )}
          >
            {t("day.time")}
          </TableHead>
          <TableHead className="w-[42%] max-md:w-auto">
            {t("day.meal")}
          </TableHead>
          <NutritionHeads
            className="w-[10%] max-md:w-[78.13px]"
            lastClassName="w-[9%]"
          />
        </tr>
      </thead>
      <TableBody className="[&_td,&_th]:py-3.25 [&_td,&_th]:align-top">
        {day.meals.map(({ time, meal }) => (
          <tr key={`${time} ${meal.id}`}>
            <th scope="row" className="pr-2.5 leading-[1.4] whitespace-nowrap">
              <b className="font-strong">{timeText(time, i18n.language)}</b>
            </th>
            <td>
              <div className="grid justify-items-start gap-0.5 pr-2.5">
                <Link
                  {...mealOfDayLink(day.id, meal.id)}
                  className="font-strong wrap-anywhere underline-offset-3 hover:underline"
                >
                  {meal.name}
                </Link>
                {(meal.foods.length > 0 || meal.supplements.length === 0) && (
                  <p className="text-sm leading-[1.45] wrap-anywhere text-muted-foreground">
                    {mealText(meal, i18n)}
                  </p>
                )}
                {meal.supplements.length > 0 && (
                  <ul className="mt-1.75 flex flex-wrap gap-x-4 gap-y-1.5 text-sm leading-[1.4]">
                    {meal.supplements.map(({ quantity, supplement }) => (
                      <li
                        key={supplement.id}
                        className="inline-flex items-center gap-2 wrap-anywhere"
                      >
                        <SupplementMini url={supplement.image_url} size="xs" />
                        {`${supplement.name}, ${amountOf(quantity, supplement.dose_unit, i18n)}`}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </td>
            <NutritionCells
              values={hasEnergy(meal.totals) ? meal.totals : null}
            />
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}
