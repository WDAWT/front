import { useState } from "react"
import { useTranslation } from "react-i18next"

import { isOutdated } from "@/api/client"
import {
  changeStatus,
  refreshFeedback,
  refreshPosts,
  type Post,
  type Status,
} from "@/api/feedback"
import { showErrorToast, showToast } from "@/components/ui/toast"

import { errorKey } from "./errors"
import { useUnsaved } from "./use-unsaved"

type StatusFormOptions = {
  isOpen: boolean
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onSaved: () => void
}

/**
 * What an admin chooses in the sheet of a post. It outlives the sheet: a question takes its place,
 * and another one opens when a phone is turned.
 */
export function useStatusForm(
  /** Still there while the sheet closes. */
  post: Post | undefined,
  { isOpen, onChange, onSaved }: StatusFormOptions
) {
  const { t } = useTranslation()
  // Until something is chosen, it follows the post.
  const [chosen, setStatus] = useState<Status>()
  const [typed, setReason] = useState<string>()
  const [savingId, setSavingId] = useState<string>()

  // Each opening starts again. While the sheet closes, it keeps what it shows.
  const openId = isOpen ? post?.id : undefined
  const [openedId, setOpenedId] = useState(openId)
  if (openId !== openedId) {
    setOpenedId(openId)
    if (openId) {
      setStatus(undefined)
      setReason(undefined)
    }
  }

  const status = chosen ?? post?.status
  const reason = typed ?? post?.decline_reason ?? ""
  const hasNewReason =
    status === "declined" && reason.trim() !== (post?.decline_reason ?? "")
  useUnsaved(isOpen && hasNewReason, onChange)

  async function save() {
    if (!post || !status) return
    setSavingId(post.id)
    try {
      await changeStatus(post.id, status, reason.trim())
      await refreshPosts()
      showToast(t("feedback.statusSaved"))
      onSaved()
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      if (isOutdated(error)) await refreshFeedback()
    } finally {
      setSavingId(undefined)
    }
  }

  return {
    status,
    setStatus,
    reason,
    setReason,
    hasChanges: status !== post?.status || hasNewReason,
    isSaving: savingId !== undefined && savingId === post?.id,
    save,
  }
}

export type StatusForm = ReturnType<typeof useStatusForm>
