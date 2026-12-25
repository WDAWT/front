import { useTranslation } from "react-i18next"

import type { Supplement } from "@/api/members"
import { deleteSupplement } from "@/api/my-supplements"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"
import { useLatest } from "@/lib/use-latest"

type DeleteSupplementProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  supplement?: Supplement
  /** Shows the page without it. */
  refresh: () => Promise<unknown>
  onClose: () => void
}

export function DeleteSupplement({
  supplement,
  refresh,
  onClose,
}: DeleteSupplementProps) {
  const { t } = useTranslation()
  const shown = useLatest(supplement)
  if (!shown) return null

  return (
    <DeleteQuestion
      isOpen={supplement !== undefined}
      onClose={onClose}
      title={t("supplement.deleteTitle", { name: shown.name })}
      text={t("supplement.deleteText")}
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
