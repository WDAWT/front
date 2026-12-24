import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { errorKey } from "@/lib/errors"
import { cn } from "@/lib/utils"

type LoadErrorProps = {
  error: unknown
  onRetry: () => void
  className?: string
}

/** Takes the place of what could not be loaded, or goes above what was loaded before. */
export function LoadError({ error, onRetry, className }: LoadErrorProps) {
  const { t } = useTranslation()

  return (
    <div
      role="alert"
      className={cn("flex flex-col items-start gap-4", className)}
    >
      <p>{t(errorKey(error))}</p>
      <Button variant="outline" onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  )
}
