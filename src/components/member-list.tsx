import { useTranslation } from "react-i18next"

import { useMe } from "@/api/me"
import type { useMembers } from "@/api/members"
import { LoadError } from "@/components/load-error"
import { MemberCard, MemberCardSkeleton } from "@/components/member-card"
import { Button } from "@/components/ui/button"

const gridClassName =
  "grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(236px,1fr))] md:gap-3.5"

export function MemberList({
  query,
}: {
  query: ReturnType<typeof useMembers>
}) {
  const { t } = useTranslation()
  const me = useMe()

  return (
    <>
      {query.isError && !query.isFetchNextPageError && (
        <LoadError
          error={query.error}
          onRetry={() => void query.refetch()}
          className="mb-7"
        />
      )}
      {query.isPending && (
        <div aria-hidden="true" className={gridClassName}>
          {Array.from({ length: 12 }, (_, index) => (
            <MemberCardSkeleton key={index} />
          ))}
        </div>
      )}
      {query.data && (
        <ul className={gridClassName}>
          {query.data.items.map((user) => (
            <li key={user.id} className="min-w-0">
              <MemberCard user={user} isMe={user.id === me.data?.id} />
            </li>
          ))}
        </ul>
      )}
      {query.hasNextPage && (
        <div className="mt-6 flex justify-center">
          {query.isFetchNextPageError && !query.isFetching ? (
            <LoadError
              error={query.error}
              onRetry={() => void query.fetchNextPage()}
            />
          ) : (
            <Button
              variant="outline"
              isPending={query.isFetchingNextPage}
              onClick={() => void query.fetchNextPage()}
            >
              {t("common.showMore")}
            </Button>
          )}
        </div>
      )}
    </>
  )
}
