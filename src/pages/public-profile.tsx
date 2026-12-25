import { Trash2Icon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Navigate, useLocation, useParams } from "react-router"

import { isAdmin, refreshMe, useMe } from "@/api/me"
import {
  isNotFound,
  useProfile,
  useSupplements,
  type Supplement,
} from "@/api/members"
import { DeleteMember } from "@/components/delete-member"
import { DeleteSupplement } from "@/components/delete-supplement"
import { LoadError } from "@/components/load-error"
import { NotFound } from "@/components/not-found"
import { ProfileHead } from "@/components/profile-head"
import { ProfileGrid, ProfileSkeleton } from "@/components/profile-grid"
import { SupplementCard } from "@/components/supplement-card"
import { SupplementSheet } from "@/components/supplement-sheet"
import { Button } from "@/components/ui/button"
import { useOpened } from "@/lib/opened"
import { useLatest } from "@/lib/use-latest"

export function PublicProfilePage() {
  const { t } = useTranslation()
  const { search } = useLocation()
  const userId = useParams().userId!
  const me = useMe()
  const profile = useProfile(userId)
  const supplements = useSupplements(userId)
  const { parameters, close } = useOpened()
  const opened = supplements.data?.find(
    ({ id }) => id === parameters.get("supplement")
  )
  const shown = useLatest(opened)
  const [deleting, setDeleting] = useState<Supplement>()
  const canDelete = isAdmin(me.data)

  /** Also asks who you are: someone may not be an admin any more. */
  const refresh = () =>
    Promise.all([profile.refetch(), supplements.refetch(), refreshMe()])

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
      <ProfileHead user={profile.data} count={supplements.data.length}>
        {canDelete && <DeleteMember member={profile.data} refresh={refresh} />}
      </ProfileHead>
      {alert}
      {supplements.data.length === 0 ? (
        <p className="text-muted-foreground">
          {t("profile.nothingYet", { username: profile.data.username })}
        </p>
      ) : (
        <ProfileGrid>
          {supplements.data.map((supplement) => (
            <li key={supplement.id}>
              <SupplementCard supplement={supplement} />
            </li>
          ))}
        </ProfileGrid>
      )}
      <SupplementSheet
        isOpen={opened !== undefined}
        supplement={shown}
        onClose={close}
        buttons={
          canDelete && (
            <Button
              variant="outline-destructive"
              onClick={() => {
                close()
                setDeleting(shown)
              }}
              className="md:mr-auto"
            >
              <Trash2Icon />
              {t("common.delete")}
            </Button>
          )
        }
      />
      <DeleteSupplement
        supplement={deleting}
        refresh={refresh}
        onClose={() => setDeleting(undefined)}
      />
    </>
  )
}
