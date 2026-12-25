import { useTranslation } from "react-i18next"

import type { Meal, Supplement } from "@/api/members"
import { deleteSupplement } from "@/api/my-supplements"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { mealsWithSupplement } from "@/lib/meal"
import { useLatest } from "@/lib/use-latest"

type DeleteSupplementProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  supplement?: Supplement
  /** Those of the same member: some may lose it. */
  meals?: Meal[]
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  onClose: () => void
}

export function DeleteSupplement({
  supplement,
  meals = [],
  refresh,
  onClose,
}: DeleteSupplementProps) {
  const { t } = useTranslation()
  const shown = useLatest(supplement)
  if (!shown) return null
  const count = mealsWithSupplement(meals, shown.id).length

  return (
    <DeleteQuestion
      isOpen={supplement !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: shown.name })}
      text={
        count > 0
          ? t("supplement.deleteTextInMeals", { count })
          : t("supplement.deleteText")
      }
      onConfirm={async () => {
        await deleteSupplement(shown.id)
        await refresh()
        showToast(t("supplement.deleted"))
        onClose()
      }}
      onOutdated={refresh}
    />
  )
}
