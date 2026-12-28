import { useMe } from "@/api/me"

import { useStored } from "./use-stored"

type SiteName = { long: string; short: string }

export const SITE_NAME: SiteName = {
  long: "What Drugs Are We Taking",
  short: "WDAWT",
}

/** A joke for one member, who can call the site this way. Nobody else sees it. */
export const JOKE_NAME: SiteName = {
  long: "Support Physiologique Éthique Réalisé Manuellement",
  short: "SPERM",
}
const JOKE_USERNAME = "Warrashy"

/** Only for a member. Without `me`, nobody knows yet who it is. */
export function useJokeName() {
  const { data: me } = useMe()
  // Only this browser remembers it: the API knows nothing about it.
  const [isAsked, setIsAsked] = useStored(
    "wdawt-sperm",
    [true, false],
    false as boolean
  )
  const isAllowed = me?.username === JOKE_USERNAME
  return { isAllowed, isOn: isAllowed && isAsked, setIsOn: setIsAsked }
}
