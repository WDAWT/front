import type { UseQueryResult } from "@tanstack/react-query"
import { useState } from "react"
import { useTranslation } from "react-i18next"

import { showErrorToast } from "@/components/ui/toast"

import { errorKey } from "./errors"

/** What is about to be deleted, with the list of what may lose it, as it was at that moment. */
export type Deleting<Item, Holder> = { item: Item; holders: Holder[] }

/**
 * To ask before something is deleted. The question says what loses it: without the list of what may
 * hold it, it would be wrong.
 */
export function useDeleting<Item, Holder>(
  holders: Pick<UseQueryResult<Holder[]>, "data" | "isFetching" | "refetch">
) {
  const { t } = useTranslation()
  const [deleting, setDeleting] = useState<Deleting<Item, Holder>>()

  async function ask(item: Item) {
    // It failed before: this is the time to try again.
    const { data, error } = holders.data
      ? { data: holders.data }
      : await holders.refetch()
    if (data) setDeleting({ item, holders: data })
    else showErrorToast(t(errorKey(error)))
  }

  return {
    deleting,
    ask,
    cancel: () => setDeleting(undefined),
    /** The list is still coming. */
    isWaiting: !holders.data && holders.isFetching,
  }
}
