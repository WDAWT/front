import { useOutletContext } from "react-router"

/** What the page of a profile knows, for each of its tabs. */
export type PublicTab = {
  userId: string
  /** Nothing while it loads: the tab waits too. */
  username?: string
  /** For an admin. */
  canDelete: boolean
  /** Shows the profile without what was deleted. */
  refresh: () => Promise<unknown>
}

export const usePublicTab = () => useOutletContext<PublicTab>()
