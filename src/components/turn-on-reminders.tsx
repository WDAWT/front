import { useState } from "react"
import { useTranslation } from "react-i18next"

import { editMe } from "@/api/me"
import { Button } from "@/components/ui/button"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"

export function TurnOnReminders({ className }: { className?: string }) {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)

  async function turnOn() {
    setIsPending(true)
    try {
      await editMe({ restock_reminders_enabled: true })
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Button
      variant="link"
      size="sm"
      isPending={isPending}
      onClick={() => void turnOn()}
      className={className}
    >
      {t("notifications.turnOnReminders")}
    </Button>
  )
}
