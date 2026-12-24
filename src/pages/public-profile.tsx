import { useTranslation } from "react-i18next"
import { Navigate, useLocation, useParams } from "react-router"

import { useMe } from "@/api/me"
import { isNotFound, useProfile, useSupplements } from "@/api/members"
import { LoadError } from "@/components/load-error"
import { NotFound } from "@/components/not-found"
import { ProfileHead } from "@/components/profile-head"
import {
  SupplementCard,
  SupplementCardSkeleton,
} from "@/components/supplement-card"
import { SupplementSheet } from "@/components/supplement-sheet"

const gridClassName =
  "grid gap-3.5 md:grid-cols-[repeat(auto-fill,minmax(340px,1fr))]"

export function PublicProfilePage() {
  const { t } = useTranslation()
  const { search } = useLocation()
  const userId = useParams().userId!
  const me = useMe()
  const profile = useProfile(userId)
  const supplements = useSupplements(userId)

  if (me.data?.id === userId) {
    return <Navigate to={{ pathname: "/me", search }} replace />
  }
  if (isNotFound(profile.error)) {
    return (
      <NotFound
        title={t("profile.notFoundTitle")}
        text={t("profile.notFoundText")}
      />
    )
  }

  const error = profile.error ?? supplements.error
  const alert = error && (
    <LoadError
      error={error}
      onRetry={() => {
        void profile.refetch()
        void supplements.refetch()
      }}
      className="mb-7"
    />
  )

  // Your own profile is on another page: we have to know who you are first.
  if (!profile.data || !supplements.data || me.isLoading) {
    return alert ?? <ProfileSkeleton />
  }
  return (
    <>
      <ProfileHead user={profile.data} count={supplements.data.length} />
      {alert}
      {supplements.data.length === 0 ? (
        <p className="text-muted-foreground">
          {t("profile.nothingYet", { username: profile.data.username })}
        </p>
      ) : (
        <ul className={gridClassName}>
          {supplements.data.map((supplement) => (
            <li key={supplement.id} className="min-w-0">
              <SupplementCard supplement={supplement} />
            </li>
          ))}
        </ul>
      )}
      <SupplementSheet supplements={supplements.data} />
    </>
  )
}

function ProfileSkeleton() {
  return (
    <div aria-hidden="true">
      <ProfileHead />
      <div className={gridClassName}>
        {[0, 1, 2].map((index) => (
          <SupplementCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}
