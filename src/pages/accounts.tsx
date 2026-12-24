import { useTranslation } from "react-i18next"

import { PageHead } from "@/components/page-head"

// Only their titles for now: lot 3 builds these pages.

export function LogInPage() {
  const { t } = useTranslation()
  return <PageHead title={t("auth.logInTitle")} />
}

export function SignUpPage() {
  const { t } = useTranslation()
  return <PageHead title={t("auth.signUpTitle")} />
}
