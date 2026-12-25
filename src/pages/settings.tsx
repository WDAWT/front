import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMe } from "@/api/me"
import { DeleteAccount } from "@/components/delete-account"
import { IdentityForm } from "@/components/identity-form"
import { LeaveQuestion } from "@/components/leave-question"
import { LoadError } from "@/components/load-error"
import { PageHead } from "@/components/page-head"
import { PasswordForm } from "@/components/password-form"
import { Preferences } from "@/components/preferences"
import { ProfilePhotos } from "@/components/profile-photos"
import { SettingsSection } from "@/components/settings-section"
import { buttonVariants } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useLeaveQuestion } from "@/lib/use-leave-question"

export function SettingsPage() {
  const { t } = useTranslation()
  const { data: me, error, refetch } = useMe()
  const [hasNewName, setHasNewName] = useState(false)
  const [hasNewPassword, setHasNewPassword] = useState(false)
  const question = useLeaveQuestion(() => hasNewName || hasNewPassword)

  return (
    <div className="mx-auto max-w-233">
      <PageHead title={t("settings.title")}>
        <Link to="/me" className={buttonVariants({ variant: "outline" })}>
          {t("nav.viewProfile")}
        </Link>
      </PageHead>
      {error && (
        <LoadError
          error={error}
          onRetry={() => void refetch()}
          className="mb-7"
        />
      )}
      <SettingsSection
        title={t("settings.photos")}
        hint={t("settings.photosRules")}
      >
        {me ? <ProfilePhotos me={me} /> : <Skeleton className="h-81" />}
      </SettingsSection>
      <SettingsSection
        title={t("settings.identity")}
        hint={t("settings.identityHint")}
      >
        {me ? (
          <IdentityForm me={me} onChange={setHasNewName} />
        ) : (
          <Skeleton className="h-70" />
        )}
      </SettingsSection>
      <SettingsSection
        title={t("settings.password")}
        hint={t("settings.passwordHint")}
      >
        <PasswordForm email={me?.email} onChange={setHasNewPassword} />
      </SettingsSection>
      <SettingsSection title={t("settings.preferences")}>
        <Preferences me={me} />
      </SettingsSection>
      <SettingsSection title={t("settings.deleteAccount")}>
        <DeleteAccount />
      </SettingsSection>
      <LeaveQuestion question={question} />
    </div>
  )
}
