import { useEffect, useEffectEvent, useState } from "react"
import { useTranslation } from "react-i18next"

import { useWorkoutLog } from "@/api/my-workout-logs"
import { showErrorToast } from "@/components/ui/toast"

import { errorKey } from "./errors"
import type { WorkoutLog } from "./log"

/** The validated workout that the address opens, even when none of those of the page is the one. */
export function useOpenedLog(id: string | null, known: WorkoutLog[]) {
  const { t } = useTranslation()
  const { log, error, isGone } = useWorkoutLog(id, known)

  // Nothing else says that it could not be read.
  const sayWhy = useEffectEvent((error: Error) => {
    if (!log) showErrorToast(t(errorKey(error)))
  })
  useEffect(() => {
    if (error) sayWhy(error)
  }, [error])

  return { log, isGone }
}

/** What has just happened to a validated workout. */
export type SavedLog = "validated" | "changed"

/**
 * Its sheet says it once, beside its name: closing it, or going back, is enough to forget it.
 *
 * `readId` is the one that is open.
 */
export function useSavedLog(readId: string | null) {
  const [saved, setSaved] = useState<{
    id: string
    as: SavedLog
    isRead?: boolean
  }>()
  // The sheet only opens after it was saved.
  const isRead = saved !== undefined && saved.id === readId
  if (isRead && !saved.isRead) setSaved({ ...saved, isRead })
  if (!isRead && saved?.isRead) setSaved(undefined)

  return {
    saved: isRead ? saved.as : undefined,
    say: (id: string, as: SavedLog) => setSaved({ id, as }),
  }
}
