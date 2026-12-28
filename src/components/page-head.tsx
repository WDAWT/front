import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/numbers"
import { cn } from "@/lib/utils"

type PageHeadProps = {
  title: string
  count?: number
  hint?: string
  /** Its button. */
  children?: ReactNode
  className?: string
}

export function PageHead({
  title,
  count,
  hint,
  children,
  className,
}: PageHeadProps) {
  const { i18n } = useTranslation()

  return (
    <div
      className={cn(
        "mb-5 flex flex-wrap justify-between gap-x-6 gap-y-3 md:mb-7",
        // Beside two lines, the button follows the last one.
        hint ? "items-end" : "items-center",
        className
      )}
    >
      <div>
        <h1 className="text-3xl font-bold max-md:text-[26px]">
          {title}
          {count !== undefined && (
            <span className="ml-2 inline-block font-medium tracking-normal text-muted-foreground">
              {formatNumber(count, i18n.language)}
            </span>
          )}
        </h1>
        {hint && <p className="mt-1.5 text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  )
}
