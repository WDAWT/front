import { useTranslation } from "react-i18next"

import { deleteFood, refreshMyFoods, type Food } from "@/api/foods"
import { refreshMyMeals } from "@/api/my-meals"
import { DeleteQuestion } from "@/components/delete-question"
import { listText } from "@/lib/text"
import { useLatest } from "@/lib/use-latest"

export type FoodToDelete = Pick<Food, "id" | "name"> & {
  /** The names of the meals that lose it. */
  meals: string[]
}

type DeleteFoodProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  food?: FoodToDelete
  onClose: () => void
  /** Once this one is deleted, or kept. */
  finalFocus: (id: string) => HTMLElement | null
}

export function DeleteFood({ food, onClose, finalFocus }: DeleteFoodProps) {
  const { t, i18n } = useTranslation()
  const shown = useLatest(food)
  if (!shown) return null

  const refresh = () => Promise.all([refreshMyFoods(), refreshMyMeals()])
  return (
    <DeleteQuestion
      isOpen={food !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: shown.name })}
      text={
        shown.meals.length === 0
          ? t("food.deleteUnused")
          : t("food.deleteUsed", {
              count: shown.meals.length,
              meals: listText(shown.meals, i18n.language),
            })
      }
      onConfirm={async () => {
        await deleteFood(shown.id)
        await refresh()
        onClose()
      }}
      onOutdated={refresh}
      finalFocus={() => finalFocus(shown.id)}
    />
  )
}
