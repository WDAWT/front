import { useBlocker } from "react-router"

export type LeaveQuestion = { stay: () => void; leave: () => void }

/**
 * Asks before another page loses what was typed, with the Back button too.
 *
 * Gives nothing until there is something to ask. `LeaveQuestion` shows it.
 */
export function useLeaveQuestion(
  hasChanges: () => boolean
): LeaveQuestion | undefined {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasChanges() && placeOf(currentLocation) !== placeOf(nextLocation)
  )
  if (blocker.state !== "blocked") return undefined
  return { stay: blocker.reset, leave: blocker.proceed }
}

/** What an address opens, whatever its tab. */
function placeOf({ pathname, search }: { pathname: string; search: string }) {
  const parameters = new URLSearchParams(search)
  parameters.delete("tab")
  return `${pathname}?${parameters}`
}
