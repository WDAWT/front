import { useTranslation } from "react-i18next"

import { PageHead } from "@/components/page-head"

/** Only its title for now: lot 8 builds this page. */
export function SettingsPage() {
  const { t } = useTranslation()
  return <PageHead title={t("settings.title")} />
}
