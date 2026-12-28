import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useMe } from "@/api/me"
import { useRestockEmails } from "@/api/restock-emails"
import { BackLink } from "@/components/back-link"
import { DeleteAccount } from "@/components/delete-account"
import { EmailForm } from "@/components/email-form"
import { HealthSettings } from "@/components/health-settings"
import { IdentityForm } from "@/components/identity-form"
import { LeaveQuestion } from "@/components/leave-question"
import { LoadError } from "@/components/load-error"
import { PageHead } from "@/components/page-head"
import { PasswordForm } from "@/components/password-form"
import { Preferences } from "@/components/preferences"
import { ProfilePhotos } from "@/components/profile-photos"
import { SettingsSection } from "@/components/settings-section"
import { StockReminders } from "@/components/stock-reminders"
import { buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { isUpToDate, useNothingOpened, useOpened } from "@/lib/opened"
import { useSectionOnceReady } from "@/lib/use-section-once-ready"

export function SettingsPage() {
  const { t } = useTranslation()
  const mine = useMe()
  const { data: me, error, refetch } = mine
  const { isPending: isWaitingForEmails } = useRestockEmails()
  useSectionOnceReady(me !== undefined && !isWaitingForEmails)
  const [hasNewName, setHasNewName] = useState(false)
  const [hasNewPassword, setHasNewPassword] = useState(false)
  const [hasNewThreshold, setHasNewThreshold] = useState(false)
  const { parameters, close, goBack, closeSaved, setHasChanges, question } =
    useOpened(() => hasNewName || hasNewPassword || hasNewThreshold)
  // Once it is confirmed, the address stays. When this happens elsewhere, saving says so: what is
  // being typed does not go away without a word.
  const [wasFixingEmail, setWasFixingEmail] = useState(false)
  const isFixingEmail =
    parameters.has("fix-email") &&
    !!me &&
    (wasFixingEmail || !me.email_verified)
  if (wasFixingEmail !== isFixingEmail) setWasFixingEmail(isFixingEmail)
  useNothingOpened(
    isUpToDate(mine) && parameters.has("fix-email") && !isFixingEmail,
    closeSaved
  )

  return (
    <div className="mx-auto max-w-233">
      <BackLink parent="/me" />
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
        <Preferences />
      </SettingsSection>
      <SettingsSection
        id="reminders"
        title={t("settings.reminders")}
        hint={t("settings.remindersText")}
      >
        {me ? (
          <StockReminders me={me} onChange={setHasNewThreshold} />
        ) : (
          <Skeleton className="h-27" />
        )}
      </SettingsSection>
      <SettingsSection
        id="health"
        title={t("settings.health")}
        hint={t("settings.healthHint")}
      >
        {me ? <HealthSettings me={me} /> : <Skeleton className="h-36" />}
      </SettingsSection>
      <SettingsSection title={t("settings.deleteAccount")}>
        <DeleteAccount />
      </SettingsSection>
      <Dialog
        open={isFixingEmail}
        onOpenChange={(_, { reason }) => close(reason)}
      >
        <DialogContent isSmall>
          {me && (
            <EmailForm
              email={me.email}
              onChange={setHasChanges}
              onClose={goBack}
              onSaved={closeSaved}
            />
          )}
          <LeaveQuestion question={question} />
        </DialogContent>
      </Dialog>
      {!isFixingEmail && <LeaveQuestion question={question} />}
    </div>
  )
}
