import { useTranslation } from "react-i18next"

import { useMe } from "@/api/me"
import { useMembers } from "@/api/members"
import { LoadError } from "@/components/load-error"
import { MemberCard, MemberCardSkeleton } from "@/components/member-card"
import { PageHead } from "@/components/page-head"
import { Button } from "@/components/ui/button"

const gridClassName =
  "grid grid-cols-2 gap-3 md:grid-cols-[repeat(auto-fill,minmax(236px,1fr))] md:gap-3.5"

export function MembersPage() {
  const { t } = useTranslation()
  const me = useMe()
  const members = useMembers()

  return (
    <>
      <PageHead
        title={t("members.title")}
        count={members.data?.total}
        hint={t("members.hint")}
      />
      {members.isError && !members.isFetchNextPageError && (
        <LoadError
          error={members.error}
          onRetry={() => void members.refetch()}
          className="mb-7"
        />
      )}
      {members.isPending && (
        <div aria-hidden="true" className={gridClassName}>
          {Array.from({ length: 12 }, (_, index) => (
            <MemberCardSkeleton key={index} />
          ))}
        </div>
      )}
      {members.data && (
        <ul className={gridClassName}>
          {members.data.items.map((user) => (
            <li key={user.id} className="min-w-0">
              <MemberCard user={user} isMe={user.id === me.data?.id} />
            </li>
          ))}
        </ul>
      )}
      {members.hasNextPage && (
        <div className="mt-6 flex justify-center">
          {members.isFetchNextPageError && !members.isFetching ? (
            <LoadError
              error={members.error}
              onRetry={() => void members.fetchNextPage()}
            />
          ) : (
            <Button
              variant="outline"
              isPending={members.isFetchingNextPage}
              onClick={() => void members.fetchNextPage()}
            >
              {t("common.showMore")}
            </Button>
          )}
        </div>
      )}
    </>
  )
}
