import { BugIcon, LightbulbIcon, LockIcon, PencilIcon } from "lucide-react"
import { useState } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useTranslation } from "react-i18next"

import { ApiError, isOutdated } from "@/api/client"
import {
  addPost,
  editPost,
  readPost,
  refreshFeedback,
  refreshPosts,
  type Category,
  type Post,
  type Status,
} from "@/api/feedback"
import { Notice } from "@/components/notice"
import { Button } from "@/components/ui/button"
import { DialogBody, DialogFooter, DialogHeader } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Segment, Segments } from "@/components/ui/segments"
import { Textarea } from "@/components/ui/textarea"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { errorKey, textOf } from "@/lib/errors"
import { descriptionError, PAGES, statusKey, titleError } from "@/lib/feedback"
import { postLink, useOpenOnPage } from "@/lib/opened"
import { useIsShown } from "@/lib/use-is-shown"
import { useUnsaved } from "@/lib/use-unsaved"

/** The words of the form follow what it sends. */
const TEXTS = {
  idea: {
    add: "feedback.addIdea",
    edit: "feedback.editIdea",
    name: "feedback.nameExampleIdea",
    description: "feedback.descriptionExampleIdea",
    sent: "feedback.ideaSent",
  },
  bug: {
    add: "feedback.addBug",
    edit: "feedback.editBug",
    name: "feedback.nameExampleBug",
    description: "feedback.descriptionExampleBug",
    sent: "feedback.bugSent",
  },
} as const

type Fields = Pick<Post, "category" | "title" | "description">

type PostFormProps = {
  /** The one to edit, or nothing to add one. */
  post?: Post
  /** What a new one starts with. */
  category: Category
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  onAdded: () => void
  /** With the category of the post, once it is saved. */
  onClose: (saved?: Category) => void
}

/** The inside of a dialog. */
export function PostForm({
  post: current,
  category: openedCategory,
  onChange,
  onAdded,
  onClose,
}: PostFormProps) {
  const { t } = useTranslation()
  const open = useOpenOnPage()
  // As it was when the form opened: only what is typed counts as a change.
  const [post] = useState(current)
  const { register, control, handleSubmit, formState } = useForm<Fields>({
    defaultValues: {
      category: post?.category ?? openedCategory,
      title: post?.title ?? "",
      description: post?.description ?? "",
    },
  })
  const { errors, isDirty, dirtyFields, isSubmitting } = formState
  /** The status that an admin gave it in the meantime. What was typed stays, to be copied. */
  const [lockedAs, setLockedAs] = useState<Status>()

  const hasTyped = !!dirtyFields.title || !!dirtyFields.description
  useUnsaved(!lockedAs && (post ? isDirty : hasTyped), onChange)

  const isShown = useIsShown()

  async function save(fields: Fields) {
    if (lockedAs) return
    const body = {
      category: fields.category,
      title: fields.title.trim(),
      description: fields.description.trim(),
    }
    try {
      const { id, category } = await (post
        ? editPost(post.id, body)
        : addPost(body))
      await refreshPosts()

      if (post) showToast(t("common.saved"))
      else {
        showToast(t(TEXTS[category].sent), {
          label: t("common.view"),
          onClick: () => open(postLink(id), PAGES[category]),
        })
      }
      if (isShown.current) {
        if (!post) onAdded()
        onChange(false)
        onClose(category)
      }
    } catch (error) {
      const isLocked =
        error instanceof ApiError && error.code === "feedback_locked"
      const status = post && isLocked ? await statusOf(post.id) : undefined
      if (status) {
        setLockedAs(status)
        return refreshPosts()
      }
      showErrorToast(t(errorKey(error)))
      if (isOutdated(error)) await refreshFeedback()
    }
  }

  const category = useWatch({ control, name: "category" })
  const texts = TEXTS[category]
  const submitKey = post ? "common.save" : "feedback.send"

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(save)(event)}
      className="flex min-h-0 grow flex-col"
    >
      <DialogHeader hint={t("feedback.formHint")}>
        {t(post ? texts.edit : texts.add)}
      </DialogHeader>
      <DialogBody>
        <Controller
          control={control}
          name="category"
          // The error of the description names what is sent.
          rules={{ deps: "description" }}
          render={({ field }) => (
            <Segments
              aria-label={t("feedback.kind")}
              value={field.value}
              onValueChange={field.onChange}
              className="justify-self-start max-md:justify-self-stretch"
            >
              <Segment value="idea" className="min-w-24 max-md:flex-1">
                <LightbulbIcon />
                {t("feedback.idea")}
              </Segment>
              <Segment value="bug" className="min-w-24 max-md:flex-1">
                <BugIcon />
                {t("feedback.bug")}
              </Segment>
            </Segments>
          )}
        />
        <Field label={t("feedback.name")} error={textOf(errors.title, t)}>
          <Input
            maxLength={100}
            autoComplete="off"
            placeholder={t(texts.name)}
            {...register("title", { validate: titleError })}
          />
        </Field>
        <Field
          label={t("feedback.description")}
          error={textOf(errors.description, t)}
        >
          <Textarea
            rows={6}
            maxLength={2000}
            placeholder={t(texts.description)}
            {...register("description", {
              validate: (value, { category }) =>
                descriptionError(value, category),
            })}
          />
        </Field>
        {lockedAs ? (
          <Locked status={t(statusKey(lockedAs, category))} />
        ) : (
          <Notice icon={PencilIcon}>{t("feedback.editable")}</Notice>
        )}
      </DialogBody>
      <DialogFooter>
        {!lockedAs && (
          <Button variant="outline" onClick={() => onClose()}>
            {t("common.cancel")}
          </Button>
        )}
        {/* The same button, so that it keeps the focus. */}
        <Button
          type={lockedAs ? "button" : "submit"}
          // Closing does not wait for the list.
          isPending={isSubmitting && !lockedAs}
          onClick={lockedAs && (() => onClose())}
        >
          {t(lockedAs ? "common.close" : submitKey)}
        </Button>
      </DialogFooter>
    </form>
  )
}

/** Nothing when it could not be read. */
async function statusOf(id: string): Promise<Status | undefined> {
  return readPost(id).then(
    ({ status }) => status,
    () => undefined
  )
}

/** An admin took the post while it was being edited. */
function Locked({ status }: { status: string }) {
  const { t } = useTranslation()

  return (
    <div
      ref={scrollTo}
      role="alert"
      className="flex items-start gap-3 rounded-card bg-warning px-4 py-3.5 text-sm text-warning-foreground"
    >
      <LockIcon className="mt-px shrink-0" />
      <p>
        <b className="block text-base font-strong">
          {t("feedback.lockedTitle")}
        </b>
        {t("feedback.lockedText", {
          status: status.replaceAll(" ", "\u00a0"),
        })}
      </p>
    </div>
  )
}

function scrollTo(element: HTMLElement | null) {
  element?.scrollIntoView({ block: "nearest" })
}
