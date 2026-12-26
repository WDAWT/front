import { useTranslation } from "react-i18next"

import type { Category, Filter, usePosts } from "@/api/feedback"
import type { useMe } from "@/api/me"
import { LoadError } from "@/components/load-error"
import { PostCard, PostCardSkeleton } from "@/components/post-card"
import { ShowMore } from "@/components/show-more"

type PostListProps = {
  category: Category
  filter: Filter
  query: ReturnType<typeof usePosts>
  me: ReturnType<typeof useMe>
  /** The day in Paris. */
  today: string
}

export function PostList({
  category,
  filter,
  query,
  me,
  today,
}: PostListProps) {
  const { t } = useTranslation()
  const posts = query.data?.items
  const failed = [query, me].find(({ isError }) => isError)

  return (
    <>
      {failed && !query.isFetchNextPageError && (
        <LoadError
          error={failed.error}
          onRetry={() => void failed.refetch()}
          className="mb-7"
        />
      )}
      {/* Without knowing who looks, a vote would seem closed. */}
      {query.isPending || me.isPending ? (
        <div aria-hidden="true" className="grid gap-3">
          {[0, 1, 2, 3, 4].map((index) => (
            <PostCardSkeleton key={index} />
          ))}
        </div>
      ) : (
        posts &&
        posts.length > 0 && (
          <ul className="grid gap-3">
            {posts.map((post) => (
              <li key={post.id}>
                <PostCard post={post} me={me.data} today={today} />
              </li>
            ))}
          </ul>
        )
      )}
      {/* The posts of the filter before stay while the next ones come, but not this line. */}
      {posts?.length === 0 && !query.isPlaceholderData && (
        <p className="py-5 text-muted-foreground">
          {t(emptyKey(category, filter === "mine"))}
        </p>
      )}
      <ShowMore query={query} />
    </>
  )
}

function emptyKey(category: Category, isMine: boolean) {
  if (category === "idea") {
    return isMine ? "feedback.noneOfMineIdea" : "feedback.noneWithStatusIdea"
  }
  return isMine ? "feedback.noneOfMineBug" : "feedback.noneWithStatusBug"
}
