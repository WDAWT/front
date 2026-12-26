import { Link } from "react-router"

import type { Post } from "@/api/feedback"
import type { Me } from "@/api/me"
import { PostAuthor } from "@/components/post-author"
import { PostStatus } from "@/components/post-status"
import { Skeleton } from "@/components/ui/skeleton"
import { VoteCapsule } from "@/components/vote-capsule"
import { cardId, rightsOn } from "@/lib/feedback"
import { postLink } from "@/lib/opened"
import { cn } from "@/lib/utils"

const cardClassName =
  "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-card border bg-card py-3.5 pr-3.5 pl-3 md:items-center md:gap-4 md:pr-4.5 md:pl-3.5"

type PostCardProps = {
  post: Post
  me?: Me
  /** The day in Paris. */
  today: string
}

export function PostCard({ post, me, today }: PostCardProps) {
  const { isMine, canVote } = rightsOn(post, me)

  return (
    <article className={cn(cardClassName, "hover:border-pill-soft")}>
      <VoteCapsule post={post} canVote={canVote} />
      <Link
        id={cardId(post.id)}
        {...postLink(post.id)}
        className="group grid min-w-0 gap-1 rounded-sm"
      >
        <div className="flex items-start justify-between gap-x-4 gap-y-1.5 max-md:flex-col-reverse">
          <h2 className="min-w-0 text-heading leading-[1.45] font-strong wrap-anywhere underline-offset-3 group-hover:underline">
            {post.title}
          </h2>
          <PostStatus post={post} />
        </div>
        <p className="line-clamp-2 max-w-[76ch] text-muted-foreground md:line-clamp-1">
          {post.description}
        </p>
        <div className="mt-1.25">
          <PostAuthor
            post={post}
            isMine={isMine}
            today={today}
            avatarClassName="size-6 text-[12px]"
          />
        </div>
      </Link>
    </article>
  )
}

export function PostCardSkeleton() {
  return (
    <div className={cardClassName}>
      <Skeleton className="h-18 w-12 rounded-full" />
      <div className="grid gap-2.5">
        <Skeleton className="h-5 w-3/5" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-5 w-2/5" />
      </div>
    </div>
  )
}
