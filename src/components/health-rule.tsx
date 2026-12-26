import { EyeIcon, LockIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import type { Me } from "@/api/me"
import { Notice, NoticeLink } from "@/components/notice"
import { ruleKey, SETTINGS_LINK_ID } from "@/lib/health"

/** Above your entries: how often you fill one in, and who reads them. */
export function HealthRule({ me }: { me?: Me }) {
  const { t } = useTranslation()
  const className = "-mt-1.5 mb-3.5 min-h-10"
  if (!me) return <div className={className} />

  const isShared = me.health_shared
  return (
    <Notice
      icon={isShared ? EyeIcon : LockIcon}
      action={
        <NoticeLink id={SETTINGS_LINK_ID} to="/settings#health">
          {t("health.settings")}
        </NoticeLink>
      }
      className={className}
    >
      {t(ruleKey(me.health_frequency, isShared))}
    </Notice>
  )
}
