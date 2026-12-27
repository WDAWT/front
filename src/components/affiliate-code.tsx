import { CheckIcon, CopyIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import { useCopy } from "@/lib/use-copy"
import { cn } from "@/lib/utils"

type AffiliateCodeProps = {
  code: string
  className?: string
}

/** Copied on click. */
export function AffiliateCode({ code, className }: AffiliateCodeProps) {
  const { t } = useTranslation()
  const { isCopied, copy } = useCopy(code)

  return (
    <>
      <button
        type="button"
        aria-label={`${t("supplement.copyCode")} ${code}`}
        onClick={() => void copy()}
        className={cn(
          "inline-flex min-h-11 max-w-full items-center gap-2.5 rounded-lg border border-dashed border-input px-3.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
          className
        )}
      >
        {t("supplement.code")}
        <b className="truncate font-bold tracking-[0.02em]">{code}</b>
        {isCopied ? <CheckIcon /> : <CopyIcon />}
      </button>
      <span role="status" className="sr-only">
        {isCopied && t("supplement.codeCopied")}
      </span>
    </>
  )
}
