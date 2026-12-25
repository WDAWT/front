import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { isOutdated } from "@/api/client"
import {
  deleteSupplement,
  refreshMySupplements,
  type MySupplement,
} from "@/api/my-supplements"
import { refreshNotifications } from "@/api/notifications"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogContent } from "@/components/ui/dialog"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"
import { useLatest } from "@/lib/use-latest"

type DeleteSupplementProps = {
  /** Asks before it deletes this one. Nothing to ask without it. */
  supplement?: MySupplement
  onClose: () => void
}

export function DeleteSupplement({
  supplement,
  onClose,
}: DeleteSupplementProps) {
  const { t } = useTranslation()
  const shown = useLatest(supplement)
  const [isPending, setIsPending] = useState(false)

  async function remove(id: string) {
    setIsPending(true)
    try {
      await deleteSupplement(id)
      // Its reminders go away with it.
      await Promise.all([refreshMySupplements(), refreshNotifications()])
      showToast(t("supplement.deleted"))
      onClose()
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      if (isOutdated(error)) {
        await refreshMySupplements()
        onClose()
      }
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AlertDialog open={supplement !== undefined} onOpenChange={onClose}>
      {shown && (
        <AlertDialogContent
          title={t("supplement.deleteTitle", { name: shown.name })}
          text={t("supplement.deleteText")}
        >
          <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="destructive"
            isPending={isPending}
            onClick={() => void remove(shown.id)}
          >
            <Trash2Icon />
            {t("common.delete")}
          </Button>
        </AlertDialogContent>
      )}
    </AlertDialog>
  )
}
