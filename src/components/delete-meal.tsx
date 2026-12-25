import { useTranslation } from "react-i18next"

import type { Meal } from "@/api/members"
import { deleteMeal } from "@/api/my-meals"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { listText } from "@/lib/text"
import { useLatest } from "@/lib/use-latest"

export type MealToDelete = Pick<Meal, "id" | "name"> & {
  /** The names of the days that lose it. */
  days: string[]
}

type DeleteMealProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  meal?: MealToDelete
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  onClose: () => void
}

export function DeleteMeal({ meal, refresh, onClose }: DeleteMealProps) {
  const { t, i18n } = useTranslation()
  const shown = useLatest(meal)
  if (!shown) return null

  return (
    <DeleteQuestion
      isOpen={meal !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: shown.name })}
      text={
        shown.days.length === 0
          ? t("meal.deleteUnused")
          : t("meal.deleteUsed", {
              count: shown.days.length,
              days: listText(shown.days, i18n.language),
            })
      }
      onConfirm={async () => {
        await deleteMeal(shown.id)
        await refresh()
        showToast(t("meal.deleted"))
        onClose()
      }}
      onOutdated={refresh}
    />
  )
}
