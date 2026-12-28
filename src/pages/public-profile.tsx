import { useTranslation } from "react-i18next"
import { Navigate, Outlet, useLocation, useParams } from "react-router"

import { isAdmin, refreshMe, useMe } from "@/api/me"
import { isNotFound } from "@/api/client"
import { useHealthEntries } from "@/api/health"
import { refreshProfile, useProfile, useWorkouts } from "@/api/members"
import { useSession } from "@/api/session"
import { DeleteMember } from "@/components/delete-member"
import { BackLink } from "@/components/back-link"
import { LoadError } from "@/components/load-error"
import { NotFound } from "@/components/not-found"
import { ProfileHead } from "@/components/profile-head"
import { ProfileTabs } from "@/components/profile-tabs"
import type { PublicTab } from "@/lib/public-tab"

/** The profile of someone else, around its tabs. */
export function PublicProfilePage() {
  const { t } = useTranslation()
  const { pathname, search } = useLocation()
  const userId = useParams().userId!
  const path = `/users/${userId}`
  const me = useMe()
  const { data: profile, error, refetch } = useProfile(userId)
  const { data: workouts } = useWorkouts(userId)
  const { data: health } = useHealthEntries(userId, {
    // They are for members. Yours are on the other page.
    enabled:
      useSession() === "member" && !me.isLoading && me.data?.id !== userId,
  })
  const canDelete = isAdmin(me.data)

  /** Also asks who you are: someone may not be an admin any more. */
  const refresh = () => Promise.all([refreshProfile(userId), refreshMe()])

  if (me.data?.id === userId) {
    return (
      <Navigate
        to={{ pathname: pathname.replace(path, "/me"), search }}
        replace
      />
    )
  }
  if (isNotFound(error)) {
    return (
      <NotFound
        title={t("profile.notFoundTitle")}
        text={t("profile.notFoundText")}
      />
    )
  }

  const alert = error && (
    <LoadError error={error} onRetry={() => void refetch()} className="mb-7" />
  )
  if (!profile && alert) return alert
  // Your own profile is on another page: we have to know who you are first.
  const shown = me.isLoading ? undefined : profile
  return (
    <>
      <BackLink parent="/" />
      <ProfileHead user={shown}>
        {shown && canDelete && (
          <DeleteMember member={shown} refresh={refresh} />
        )}
      </ProfileHead>
      {alert}
      <ProfileTabs
        path={path}
        user={shown}
        workoutsCount={workouts?.length}
        healthCount={health?.total}
      />
      <Outlet
        context={
          {
            userId,
            username: shown?.username,
            canDelete,
            refresh,
          } satisfies PublicTab
        }
      />
    </>
  )
}
