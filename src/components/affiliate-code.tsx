import { CheckIcon, CopyIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { showErrorToast } from "@/components/ui/toast"
import { cn } from "@/lib/utils"

type AffiliateCodeProps = {
  code: string
  className?: string
}

/** Copied on click. */
export function AffiliateCode({ code, className }: AffiliateCodeProps) {
  const { t } = useTranslation()
  /** A new number for each copy: the two seconds start again. */
  const [copies, setCopies] = useState(0)
  const isCopied = copies > 0

  useEffect(() => {
    if (copies === 0) return
    const timer = setTimeout(() => setCopies(0), 2_000)
    return () => clearTimeout(timer)
  }, [copies])

  async function copy() {
    try {
      await navigator.clipboard.writeText(code)
      setCopies(copies + 1)
    } catch {
      showErrorToast(t("errors.unknown"))
    }
  }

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
