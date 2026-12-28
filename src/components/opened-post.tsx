import { useEffect, useEffectEvent, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { usePost, type Category, type Post } from "@/api/feedback"
import type { Me } from "@/api/me"
import { DeletePost } from "@/components/delete-post"
import { LeaveQuestion } from "@/components/leave-question"
import { PostForm } from "@/components/post-form"
import { PostSheet } from "@/components/post-sheet"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"
import { ADD_POST_ID, cardId, PAGES, rightsOn } from "@/lib/feedback"
import { useNothingOpened, useOpened, useOpenedForm } from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"
import { useStatusForm } from "@/lib/use-status-form"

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
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { parameters, close, goBack, closeSaved, setHasChanges, question } =
    useOpened()
  const id = parameters.get("post")
  // It may be on another page of the list, or in the other tab.
  const { post, error, isGone } = usePost(id ?? parameters.get("edit"))
  const shownPost = useLatest(post)

  // Nothing else says that it could not be read.
  const sayWhy = useEffectEvent((error: Error) => {
    if (!post) showErrorToast(t(errorKey(error)))
  })
  useEffect(() => {
    if (error) sayWhy(error)
  }, [error])

  // Without knowing who looks, it would seem to be the post of someone else.
  const isReading = id !== null && post !== undefined && me !== undefined
  const status = useStatusForm(shownPost, {
    isOpen: isReading,
    onChange: setHasChanges,
    onSaved: closeSaved,
  })

  // The question takes the place of the sheet, which comes back without an answer. It comes back
  // too when leaving would lose something: that is where it asks.
  const [isDeleting, setIsDeleting] = useState(false)
  if (isDeleting && (!isReading || question)) setIsDeleting(false)

  const form = useOpenedForm(
    parameters,
    post && rightsOn(post, me).canEdit ? [post] : []
  )
  // Without the right to edit it, nothing opens either.
  const isKnown = isGone || (post !== undefined && me !== undefined)
  useNothingOpened(
    (isGone && id !== null) || (form.isMissing && isKnown),
    closeSaved
  )

  function closeForm(saved: Category) {
    if (saved === category) closeSaved()
    else void navigate(PAGES[saved], { replace: true })
  }

  return (
    <>
      <PostSheet
        isOpen={isReading && !isDeleting}
        post={shownPost}
        me={me}
        today={today}
        form={status}
        question={question}
        onDelete={() => setIsDeleting(true)}
        onClose={close}
        finalFocus={() => focusAfter(shownPost)}
      />
      {shownPost && (
        <DeletePost
          isOpen={isDeleting && isReading}
          post={shownPost}
          onDeleted={closeSaved}
          onClose={() => setIsDeleting(false)}
          finalFocus={() => focusAfter(shownPost)}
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
            onClose={goBack}
            onSaved={closeForm}
          />
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
    </>
  )
}

/** To its card or, when this one went away, to the button that adds a post. */
function focusAfter(post?: Post) {
  return (
    (post && document.getElementById(cardId(post.id))) ??
    document.getElementById(ADD_POST_ID)
  )
}
