import { Loader2Icon } from "lucide-react"
import type { ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"

export function Spinner({ className, ...props }: ComponentProps<"svg">) {
  const { t } = useTranslation()

  return (
    <Loader2Icon
      data-slot="spinner"
      role="status"
      aria-label={t("common.loading")}
      className={cn("animate-spin", className)}
      {...props}
    />
  )
}
