import { useTranslation } from "react-i18next"

import { formatNumber } from "@/lib/numbers"

type SectionHeadProps = {
  title: string
  count?: number
}

/** The title of a part of a page. */
export function SectionHead({ title, count }: SectionHeadProps) {
  const { i18n } = useTranslation()

  return (
    <h2 className="mb-3.5 text-xl font-strong md:mb-4">
      {title}
      {count !== undefined && (
        <span className="ml-2 inline-block font-medium tracking-normal text-muted-foreground">
          {formatNumber(count, i18n.language)}
        </span>
      )}
    </h2>
  )
}
