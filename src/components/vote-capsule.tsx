import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { ArrowUpIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import type { Post } from "@/api/feedback"
import { formatNumber } from "@/lib/numbers"
import { useVote } from "@/lib/use-vote"
import { cn } from "@/lib/utils"

type VoteCapsuleProps = {
  post: Pick<Post, "id" | "title" | "voted" | "votes_count">
  /** Only the number is left when nobody can vote, or not you. */
  canVote: boolean
}

/** Cut in two, like those of the week. The arrow is on top, and fills up with your vote. */
export function VoteCapsule({ post, canVote }: VoteCapsuleProps) {
  const { t, i18n } = useTranslation()
  const { voted, votes_count: count, title } = post
  const { isPending, onClick } = useVote(post)
  const number = formatNumber(count, i18n.language)

  if (!canVote) {
    return (
      <p className="flex h-18 w-12 flex-col justify-center text-center leading-[1.35] tabular-nums">
        <b className="text-[17px] font-strong">{number}</b>
        <span className="text-xs leading-[1.35] text-muted-foreground">
          {t("feedback.votesUnit", { count })}
        </span>
      </p>
    )
  }
  return (
    <ButtonPrimitive
      aria-label={t(voted ? "feedback.unvoteFor" : "feedback.voteFor", {
        count,
        title,
      })}
      disabled={isPending}
      focusableWhenDisabled
      onClick={onClick}
      className="group grid h-18 w-12 grid-rows-2 gap-0.75 overflow-hidden rounded-full tabular-nums *:grid *:place-items-center"
    >
      <span
        className={cn(
          "pt-1",
          voted
            ? "bg-primary text-primary-foreground"
            : "bg-pill-empty group-hover:bg-pill-soft"
        )}
      >
        <ArrowUpIcon />
      </span>
      <b
        className={cn(
          "pb-1.25 font-strong",
          voted ? "bg-accent text-accent-foreground" : "bg-muted"
        )}
      >
        {number}
      </b>
    </ButtonPrimitive>
  )
}
