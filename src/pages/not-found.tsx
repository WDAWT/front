import { useTranslation } from "react-i18next"

import { NotFound } from "@/components/not-found"

export function NotFoundPage() {
  const { t } = useTranslation()
  return <NotFound title={t("notFound.title")} text={t("notFound.text")} />
}
