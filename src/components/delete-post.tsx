import { useTranslation } from "react-i18next"

import {
  deletePost,
  refreshFeedback,
  refreshPosts,
  type Post,
} from "@/api/feedback"
import { DeleteQuestion } from "@/components/delete-question"
import { showToast } from "@/components/ui/toast"

type DeletePostProps = {
  isOpen: boolean
  /** Still there while the question closes. */
  post: Post
  onDeleted: () => void
  onClose: () => void
  /** Once it is deleted, or kept. */
  finalFocus: () => HTMLElement | null
}

export function DeletePost({
  isOpen,
  post,
  onDeleted,
  onClose,
  finalFocus,
}: DeletePostProps) {
  const { t } = useTranslation()
  const { title, votes_count: count } = post
  const isIdea = post.category === "idea"

  return (
    <DeleteQuestion
      isOpen={isOpen}
      onClose={onClose}
      title={t(isIdea ? "feedback.deleteIdeaTitle" : "feedback.deleteBugTitle")}
      text={
        count === 0
          ? t("feedback.deleteText", { title })
          : t("feedback.deleteTextVotes", { title, count })
      }
      onConfirm={async () => {
        await deletePost(post.id)
        await refreshPosts()
        showToast(t(isIdea ? "feedback.ideaDeleted" : "feedback.bugDeleted"))
        onDeleted()
      }}
      onOutdated={refreshFeedback}
      finalFocus={finalFocus}
    />
  )
}
