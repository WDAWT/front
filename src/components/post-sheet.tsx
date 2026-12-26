import {
  ArrowUpIcon,
  CheckIcon,
  LockIcon,
  PencilIcon,
  Trash2Icon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import type { Post } from "@/api/feedback"
import type { Me } from "@/api/me"
import { LeaveQuestion } from "@/components/leave-question"
import { Notice } from "@/components/notice"
import { PostAuthor } from "@/components/post-author"
import { PostStatus } from "@/components/post-status"
import { Button, buttonVariants } from "@/components/ui/button"
import { DialogTitle } from "@/components/ui/dialog"
import { Field } from "@/components/ui/field"
import { Segment, Segments } from "@/components/ui/segments"
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import {
  frozenKey,
  rightsOn,
  STATUSES,
  statusKey,
  votesKey,
} from "@/lib/feedback"
import { editLink } from "@/lib/opened"
import type { LeaveQuestion as Question } from "@/lib/use-leave-question"
import type { StatusForm } from "@/lib/use-status-form"
import { useVote } from "@/lib/use-vote"

type PostViewProps = {
  post: Post
  me?: Me
  /** The day in Paris. */
  today: string
  /** For an admin. */
  form: StatusForm
  /** Asks before it deletes the post. */
  onDelete: () => void
}

type PostSheetProps = Omit<PostViewProps, "post"> & {
  isOpen: boolean
  /** Still there while the sheet closes. */
  post?: Post
  question?: Question
  onClose: (reason: string) => void
  /** Where the focus goes then. */
  finalFocus: () => HTMLElement | null
}

/** An idea or a bug, to read. An admin changes its status there. */
export function PostSheet({
  isOpen,
  post,
  question,
  onClose,
  finalFocus,
  ...props
}: PostSheetProps) {
  return (
    <Sheet isOpen={isOpen} onClose={onClose} finalFocus={finalFocus} isText>
      {post && <PostView key={post.id} {...props} post={post} />}
      <LeaveQuestion question={question} />
    </Sheet>
  )
}

function PostView({ post, me, today, form, onDelete }: PostViewProps) {
  const { t } = useTranslation()
  const { state } = useLocation()
  const { isMine, canVote, canEdit, canDelete, canChangeStatus } = rightsOn(
    post,
    me
  )
  const frozen = isMine && !canChangeStatus && frozenKey(post.status)

  return (
    <>
      <SheetBody>
        <div className="grid justify-items-start gap-2.5 pr-12">
          <PostStatus post={post} />
          <DialogTitle className="text-2xl font-bold wrap-anywhere max-md:text-[22px]">
            {post.title}
          </DialogTitle>
          <PostAuthor
            post={post}
            isMine={isMine}
            today={today}
            avatarClassName="size-7 text-[13px]"
          />
        </div>
        <p className="wrap-anywhere whitespace-pre-line">{post.description}</p>
        {/* An admin reads it in the field. */}
        {post.decline_reason && !canChangeStatus && (
          <div className="grid gap-0.5 rounded-card border px-4 py-3.5">
            <b className="font-strong">{t("feedback.reason")}</b>
            <p className="wrap-anywhere whitespace-pre-line">
              {post.decline_reason}
            </p>
          </div>
        )}
        <Votes post={post} isMine={isMine} canVote={canVote} />
        {frozen && <Notice icon={LockIcon}>{t(frozen)}</Notice>}
        {canChangeStatus && <StatusFields post={post} form={form} />}
      </SheetBody>
      {(canEdit || canDelete) && (
        <SheetFooter>
          {canDelete && (
            <Button
              variant="outline-destructive"
              onClick={onDelete}
              className="md:mr-auto"
            >
              <Trash2Icon />
              {t("common.delete")}
            </Button>
          )}
          {canEdit && (
            <Link
              {...editLink(post.id)}
              // In its place: the form closes on the page.
              replace
              state={state}
              className={buttonVariants({ variant: "outline" })}
            >
              <PencilIcon />
              {t("common.edit")}
            </Link>
          )}
          {canChangeStatus && (
            <Button
              disabled={!form.hasChanges && !form.isSaving}
              isPending={form.isSaving}
              onClick={() => void form.save()}
            >
              {t("common.save")}
            </Button>
          )}
        </SheetFooter>
      )}
    </>
  )
}

type VotesProps = { post: Post; isMine: boolean; canVote: boolean }

function Votes({ post, isMine, canVote }: VotesProps) {
  const { t } = useTranslation()
  const button = useVote(post)

  return (
    <div className="flex items-center justify-between gap-x-5 gap-y-3 rounded-tile bg-muted py-3.5 pr-4 pl-4.5 max-md:flex-wrap">
      <p>
        <b className="block text-lg leading-[1.4] font-strong tabular-nums">
          {t("feedback.votes", { count: post.votes_count })}
        </b>
        <span className="block text-sm text-muted-foreground">
          {t(votesKey(post, isMine))}
        </span>
      </p>
      {canVote && (
        <Button
          variant={post.voted ? "outline" : "default"}
          className="max-md:flex-auto"
          {...button}
        >
          {post.voted ? <CheckIcon /> : <ArrowUpIcon />}
          {t(post.voted ? "feedback.unvote" : "feedback.vote")}
        </Button>
      )}
    </div>
  )
}

type StatusFieldsProps = {
  post: Post
  form: StatusForm
}

/** For an admin. */
function StatusFields({ post, form }: StatusFieldsProps) {
  const { t } = useTranslation()

  return (
    <div className="grid gap-2.5 border-t pt-5.5">
      <span aria-hidden="true" className="text-sm font-semibold">
        {t("feedback.status")}
      </span>
      <Segments
        aria-label={t("feedback.status")}
        value={form.status}
        onValueChange={form.setStatus}
        className="justify-self-start max-md:grid max-md:grid-cols-2 max-md:justify-self-stretch"
      >
        {STATUSES.map((status) => (
          <Segment key={status} value={status}>
            {t(statusKey(status, post.category))}
          </Segment>
        ))}
      </Segments>
      {form.status === "declined" && (
        <div className="mt-2">
          <Field
            label={t("feedback.giveReason")}
            isOptional
            hint={t("feedback.giveReasonHint")}
          >
            <Textarea
              rows={3}
              maxLength={500}
              value={form.reason}
              onValueChange={form.setReason}
            />
          </Field>
        </div>
      )}
    </div>
  )
}
