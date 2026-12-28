import { LockIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { useHealthEntries, type HealthEntry } from "@/api/health"
import { useSession } from "@/api/session"
import { AccountMark } from "@/components/account-text"
import { HealthCard, HealthCardSkeleton } from "@/components/health-card"
import { HealthSheet } from "@/components/health-sheet"
import { ProfileGrid } from "@/components/profile-grid"
import { ShowMore } from "@/components/show-more"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { dayOf } from "@/lib/dates"
import { entryCardId } from "@/lib/health"
import { logInAddress } from "@/lib/log-in-address"
import { useNothingOpened, useOpened } from "@/lib/opened"
import { usePublicTab } from "@/lib/public-tab"
import { useNow } from "@/lib/use-now"
import { useOpenedEntry } from "@/lib/use-opened-entry"

/** The health entries of someone else, when they share them. Only members read them. */
export function PublicHealthPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const { userId, username } = usePublicTab()
  const isMember = useSession() === "member"
  const entries = useHealthEntries(userId, {
    // Your own are on another page: we have to know who you are first.
    enabled: isMember && username !== undefined,
  })
  const today = dayOf(useNow())

  if (username && !isMember) {
    return (
      <Shut
        title={t("health.membersTitle")}
        text={t("health.membersText", { username })}
      >
        <Link to={logInAddress(location)} className={buttonVariants()}>
          {t("nav.logIn")}
        </Link>
      </Shut>
    )
  }
  if (username && entries.data?.isPrivate) {
    return (
      <Shut
        title={t("health.privateTitle", { username })}
        text={t("health.privateText")}
      />
    )
  }
  return (
    <>
      <ProfileGrid
        query={{
          data: entries.data?.items,
          // The button under the list says it.
          error: entries.isFetchNextPageError ? null : entries.error,
          refetch: entries.refetch,
        }}
        isWaiting={!username}
        skeleton={<HealthCardSkeleton />}
        empty={
          <p className="text-muted-foreground">
            {t("profile.noHealth", { username })}
          </p>
        }
      >
        {(entry) => <HealthCard entry={entry} today={today} />}
      </ProfileGrid>
      <ShowMore query={entries} className="mt-5">
        {t("health.showOlder")}
      </ShowMore>
      <Opened userId={userId} entries={entries.data?.items} today={today} />
    </>
  )
}

type OpenedProps = {
  userId: string
  entries?: HealthEntry[]
  today: string
}

function Opened({ userId, entries, today }: OpenedProps) {
  const { parameters, close, closeSaved } = useOpened()
  const { opened, shown, isGone } = useOpenedEntry(
    parameters.get("entry"),
    entries,
    userId
  )
  useNothingOpened(isGone, closeSaved)

  return (
    <HealthSheet
      isOpen={opened !== undefined}
      entry={shown}
      today={today}
      onClose={close}
      finalFocus={() =>
        shown ? document.getElementById(entryCardId(shown.id)) : null
      }
    />
  )
}

type ShutProps = {
  title: string
  text: string
  /** What to do about it. */
  children?: ReactNode
}

/** Takes the place of the entries. It does not say how many there are, or if there are any. */
function Shut({ title, text, children }: ShutProps) {
  return (
    <Card className="grid justify-items-center gap-5 py-8 text-center md:py-12">
      <AccountMark icon={LockIcon} isOff />
      <div>
        <h2 className="text-xl font-strong">{title}</h2>
        <p className="mx-auto mt-1.5 max-w-[56ch] text-muted-foreground">
          {text}
        </p>
      </div>
      {children}
    </Card>
  )
}
