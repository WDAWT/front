import { useTranslation } from "react-i18next"

import type { Post } from "@/api/feedback"
import { Avatar } from "@/components/ui/avatar"
import { ageOf } from "@/lib/notification"

type PostAuthorProps = {
  post: Pick<Post, "author" | "created_at">
  isMine: boolean
  /** The day in Paris. */
  today: string
  /** The size of the picture. */
  avatarClassName: string
}

/** Who wrote it, and when. */
export function PostAuthor({
  post: { author, created_at },
  isMine,
  today,
  avatarClassName,
}: PostAuthorProps) {
  const { t, i18n } = useTranslation()

  return (
    <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
      {author && <Avatar user={author} className={avatarClassName} />}
      <span className="min-w-0 wrap-anywhere">
        <b className="font-semibold text-foreground">
          {isMine
            ? t("members.you")
            : (author?.username ?? t("feedback.deletedAccount"))}
        </b>
        {`, ${ageOf(created_at, today, i18n)}`}
      </span>
    </p>
  )
}
