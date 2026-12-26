import { useState } from "react"
import { useTranslation } from "react-i18next"

import { isOutdated } from "@/api/client"
import { refreshFeedback, vote, type Post } from "@/api/feedback"
import { showErrorToast } from "@/components/ui/toast"

import { errorKey } from "./errors"

/** For the button that votes, then takes the vote back. */
export function useVote({ id, voted }: Pick<Post, "id" | "voted">) {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)

  async function change() {
    setIsPending(true)
    try {
      await vote(id, !voted)
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      if (isOutdated(error)) await refreshFeedback()
    } finally {
      setIsPending(false)
    }
  }

  return { isPending, onClick: () => void change() }
}
