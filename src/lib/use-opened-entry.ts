import { useEffect, useEffectEvent } from "react"
import { useTranslation } from "react-i18next"

import { useHealthEntry, type HealthEntry } from "@/api/health"
import { showErrorToast } from "@/components/ui/toast"

import { errorKey } from "./errors"
import { useLatest } from "./use-latest"

/** The health entry that the address opens above the ones of its owner, wherever it is in the list. */
export function useOpenedEntry(
  id: string | null,
  entries: HealthEntry[] | undefined,
  ownerId: string | undefined
) {
  const { t } = useTranslation()
  const { entry, error, isGone } = useHealthEntry(id, entries)

  // Nothing else says that it could not be read.
  const sayWhy = useEffectEvent((error: Error) => {
    if (!entry) showErrorToast(t(errorKey(error)))
  })
  useEffect(() => {
    if (error) sayWhy(error)
  }, [error])

  // The address of an entry only opens it on the page of its owner.
  const opened = entry?.owner_id === ownerId ? entry : undefined
  return {
    opened,
    shown: useLatest(opened),
    /** It does not exist any more, or it is not here. */
    isGone: isGone || (entry !== undefined && !opened),
  }
}
