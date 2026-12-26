import { PlusIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import type { MySupplement } from "@/api/my-supplements"
import { resultClassName, Results } from "@/components/form-lines"
import { SupplementMini } from "@/components/supplement-mini"
import { Button } from "@/components/ui/button"
import { doseAmount } from "@/lib/dose"
import { cn } from "@/lib/utils"

type SupplementPickerProps = {
  /** Those that can still be added. */
  supplements: MySupplement[]
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  onChoose: (supplement: MySupplement) => void
}

export function SupplementPicker({
  supplements,
  isOpen,
  onOpenChange,
  onChoose,
}: SupplementPickerProps) {
  const { t, i18n } = useTranslation()

  return (
    <div>
      <Button
        data-add=""
        variant="outline"
        aria-expanded={isOpen}
        onClick={() => onOpenChange(!isOpen)}
      >
        <PlusIcon />
        {t("form.addTitle")}
      </Button>
      {isOpen && (
        <Results>
          <ul>
            {supplements.map((supplement) => (
              <li key={supplement.id}>
                <button
                  type="button"
                  onClick={() => onChoose(supplement)}
                  className={cn(
                    resultClassName,
                    "grid-cols-[auto_minmax(0,1fr)_auto] hover:bg-muted"
                  )}
                >
                  <SupplementMini url={supplement.image_url} />
                  <span className="wrap-anywhere">{supplement.name}</span>
                  <span className="text-sm leading-[1.4] whitespace-nowrap text-muted-foreground tabular-nums">
                    {doseAmount(supplement, i18n)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Results>
      )}
    </div>
  )
}
