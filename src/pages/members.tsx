import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { api, dataOf } from "@/api/client"
import { LoadError } from "@/components/load-error"
import { PageHead } from "@/components/page-head"

/** Only their number for now: lot 4 adds their cards. */
export function MembersPage() {
  const { t } = useTranslation()
  const members = useQuery({
    queryKey: ["members"],
    queryFn: ({ signal }) => dataOf(api.GET("/api/v1/users", { signal })),
  })

  return (
    <>
      <PageHead
        title={t("members.title")}
        count={members.data?.total}
        hint={t("members.hint")}
      />
      {members.isError && (
        <LoadError
          error={members.error}
          onRetry={() => void members.refetch()}
        />
      )}
    </>
  )
}
