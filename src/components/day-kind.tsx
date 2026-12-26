import { useTranslation } from "react-i18next"

import { Badge } from "@/components/ui/badge"
import type { DayKind } from "@/lib/diet-day"
import { cn } from "@/lib/utils"

type DayKindBadgeProps = {
  kind: DayKind
  /** After the name of a day, instead of before a line. */
  isInTitle?: boolean
}

/** « OFF », « ON » or « Entraînement » */
export function DayKindBadge({ kind, isInTitle }: DayKindBadgeProps) {
  const { t } = useTranslation()

  return (
    <Badge
      variant={kind === "diet" ? "muted" : "default"}
      className={cn(
        "inline-block",
        isInTitle ? "ml-2.5 align-[3px] tracking-normal" : "mr-2"
      )}
    >
      {t(`day.${kind}_short`)}
    </Badge>
  )
}
