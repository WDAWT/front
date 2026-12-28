import { useTranslation } from "react-i18next"

import type { Meal, Supplement } from "@/api/members"
import { deleteSupplement } from "@/api/my-supplements"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { mealsWithSupplement } from "@/lib/meal"
import type { Deleting } from "@/lib/use-deleting"
import { useLatest } from "@/lib/use-latest"

type DeleteSupplementProps = {
  /** Asks before it deletes this supplement, that some meals lose. Nothing to ask without it. */
  deleting?: Deleting<Supplement, Meal>
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  /** Closes what showed it. */
  onDeleted: () => void
  onClose: () => void
}

export function DeleteSupplement({
  deleting,
  refresh,
  onDeleted,
  onClose,
}: DeleteSupplementProps) {
  const { t } = useTranslation()
  const shown = useLatest(deleting)
  if (!shown) return null
  const { item: supplement, holders } = shown
  const count = mealsWithSupplement(holders, supplement.id).length

  return (
    <DeleteQuestion
      isOpen={deleting !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: supplement.name })}
      text={
        count > 0
          ? t("supplement.deleteTextInMeals", { count })
          : t("supplement.deleteText")
      }
      onConfirm={async () => {
        await deleteSupplement(supplement.id)
        await refresh()
        showToast(t("supplement.deleted"))
        onClose()
        onDeleted()
      }}
      onOutdated={refresh}
    />
  )
}
