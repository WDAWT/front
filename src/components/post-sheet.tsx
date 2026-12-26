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
import { Notice } from "@/components/notice"
import { PostAuthor } from "@/components/post-author"
import { PostStatus } from "@/components/post-status"
import { Button, buttonVariants } from "@/components/ui/button"
import { DialogTitle } from "@/components/ui/dialog"
import { Sheet, SheetBody, SheetFooter } from "@/components/ui/sheet"
import { frozenKey, rightsOn, votesKey } from "@/lib/feedback"
import { editLink } from "@/lib/opened"
import { useVote } from "@/lib/use-vote"

type PostViewProps = {
  post: Post
  me?: Me
  /** The day in Paris. */
  today: string
  /** Asks before it deletes the post. */
  onDelete: () => void
  onClose: (reason?: string) => void
}

type PostSheetProps = Omit<PostViewProps, "post"> & {
  isOpen: boolean
  /** Still there while the sheet closes. */
  post?: Post
}

/** An idea or a bug, to read. */
export function PostSheet({ isOpen, ...props }: PostSheetProps) {
  const { post, onClose } = props

  return (
    <Sheet isOpen={isOpen} onClose={onClose} isText>
      {post && <PostView key={post.id} {...props} post={post} />}
    </Sheet>
  )
}

function PostView({ post, me, today, onDelete }: PostViewProps) {
  const { t } = useTranslation()
  const { state } = useLocation()
  const { isMine, canVote, canEdit, canDelete } = rightsOn(post, me)
  const frozen = isMine && !canDelete && frozenKey(post.status)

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
        {post.decline_reason && (
          <div className="grid gap-0.5 rounded-card border px-4 py-3.5">
            <b className="font-strong">{t("feedback.reason")}</b>
            <p className="wrap-anywhere whitespace-pre-line">
              {post.decline_reason}
            </p>
          </div>
        )}
        <Votes post={post} isMine={isMine} canVote={canVote} />
        {frozen && <Notice icon={LockIcon}>{t(frozen)}</Notice>}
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
