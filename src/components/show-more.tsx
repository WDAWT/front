import type { UseInfiniteQueryResult } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"

import { LoadError } from "@/components/load-error"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type ShowMoreProps = {
  query: UseInfiniteQueryResult
  className?: string
  /** What the button says, when « Voir plus » is not enough. */
  children?: string
}

/** Under a list that has another page. */
export function ShowMore({ query, className, children }: ShowMoreProps) {
  const { t } = useTranslation()
  if (!query.hasNextPage) return null

  return (
    <div className={cn("mt-6 flex justify-center", className)}>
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
          {children ?? t("common.showMore")}
        </Button>
      )}
    </div>
  )
}
