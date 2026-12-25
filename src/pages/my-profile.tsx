import { PencilIcon } from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, Outlet } from "react-router"

import { useMe } from "@/api/me"
import { LoadError } from "@/components/load-error"
import { ProfileHead } from "@/components/profile-head"
import { ProfileTabs } from "@/components/profile-tabs"
import { buttonVariants } from "@/components/ui/button"

/** Your own profile, around its tabs. */
export function MyProfilePage() {
  const { t } = useTranslation()
  const { data: me, error, refetch } = useMe()

  const alert = error && (
    <LoadError error={error} onRetry={() => void refetch()} className="mb-7" />
  )
  if (!me && alert) return alert
  return (
    <>
      <ProfileHead user={me}>
        <Link to="/settings" className={buttonVariants({ variant: "outline" })}>
          <PencilIcon />
          {t("nav.editProfile")}
        </Link>
      </ProfileHead>
      {alert}
      <ProfileTabs path="/me" user={me} />
      <Outlet />
    </>
  )
}
