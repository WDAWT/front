import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { errorKey } from "@/lib/errors"

type LoadErrorProps = {
  error: unknown
  onRetry: () => void
}

/** Takes the place of what could not be loaded. */
export function LoadError({ error, onRetry }: LoadErrorProps) {
  const { t } = useTranslation()

  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <p>{t(errorKey(error))}</p>
      <Button variant="outline" onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  )
}
