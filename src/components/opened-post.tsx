import { useState } from "react"
import { useNavigate } from "react-router"

import { usePost, type Category } from "@/api/feedback"
import type { Me } from "@/api/me"
import { DeletePost } from "@/components/delete-post"
import { LeaveQuestion } from "@/components/leave-question"
import { PostForm } from "@/components/post-form"
import { PostSheet } from "@/components/post-sheet"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { PAGES, rightsOn } from "@/lib/feedback"
import { useOpened, useOpenedForm } from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"

type OpenedPostProps = {
  /** The tab under it. */
  category: Category
  me?: Me
  /** The day in Paris. */
  today: string
  onAdded: () => void
}

/** What the address opens above the page: a sheet, a form, and what they ask. */
export function OpenedPost({ category, me, today, onAdded }: OpenedPostProps) {
  const navigate = useNavigate()
  const { parameters, close, setHasChanges, question } = useOpened()
  const id = parameters.get("post")
  // It may be on another page of the list, or in the other tab.
  const post = usePost(id ?? parameters.get("edit"))
  const shownPost = useLatest(post)

  const isReading = id !== null && post !== undefined
  // The question takes the place of the sheet, which comes back without an answer.
  const [isDeleting, setIsDeleting] = useState(false)
  if (isDeleting && !isReading) setIsDeleting(false)

  const form = useOpenedForm(
    parameters,
    post && rightsOn(post, me).canEdit ? [post] : []
  )

  function closeForm(saved = category) {
    if (saved === category) close()
    else void navigate(PAGES[saved], { replace: true })
  }

  return (
    <>
      <PostSheet
        isOpen={isReading && !isDeleting}
        post={shownPost}
        me={me}
        today={today}
        question={question}
        onChange={setHasChanges}
        onDelete={() => setIsDeleting(true)}
        onClose={close}
      />
      {shownPost && (
        <DeletePost
          isOpen={isDeleting && isReading}
          post={shownPost}
          onDeleted={close}
          onClose={() => setIsDeleting(false)}
        />
      )}
      <Dialog
        open={form.isOpen}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent isFull className="md:max-w-160">
          <PostForm
            key={form.key}
            post={form.item}
            category={category}
            onChange={setHasChanges}
            onAdded={onAdded}
            onClose={closeForm}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
    </>
  )
}
