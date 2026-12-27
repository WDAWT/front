import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { showErrorToast } from "@/components/ui/toast"

/** Copies a text. For two seconds, `isCopied` says that it is done. */
export function useCopy(text: string) {
  const { t } = useTranslation()
  /** A new number for each copy: the two seconds start again. */
  const [copies, setCopies] = useState(0)

  useEffect(() => {
    if (copies === 0) return
    const timer = setTimeout(() => setCopies(0), 2_000)
    return () => clearTimeout(timer)
  }, [copies])

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopies(copies + 1)
    } catch {
      showErrorToast(t("errors.unknown"))
    }
  }

  return { isCopied: copies > 0, copy }
}
