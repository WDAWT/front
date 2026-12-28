import { useTranslation } from "react-i18next"

import type { DietDay } from "@/api/members"
import { refreshMyDietDays, reorderDietDays } from "@/api/my-diet-days"
import { Reorder, type ReorderProps } from "@/components/reorder"

/** The inside of a dialog. */
export function ReorderDays({
  days,
  ...props
}: ReorderProps & { days: DietDay[] }) {
  const { t } = useTranslation()

  return (
    <Reorder
      title={t("day.reorderTitle")}
      hint={t("day.reorderHint")}
      done={t("day.reordered")}
      items={days}
      save={reorderDietDays}
      refresh={refreshMyDietDays}
      {...props}
    />
  )
}
