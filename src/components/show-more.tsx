import type { UseInfiniteQueryResult } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { LoadError } from "@/components/load-error"
import { Button } from "@/components/ui/button"

/** Under a list that has another page. */
export function ShowMore({ query }: { query: UseInfiniteQueryResult }) {
  const { t } = useTranslation()
  if (!query.hasNextPage) return null

  return (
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
  )
}
