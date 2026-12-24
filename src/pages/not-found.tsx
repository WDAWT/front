import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { PageHead } from "@/components/page-head"
import { buttonVariants } from "@/components/ui/button"

export function NotFoundPage() {
  const { t } = useTranslation()

  return (
    <>
      <PageHead title={t("notFound.title")} hint={t("notFound.text")} />
      <Link to="/" className={buttonVariants()}>
        {t("notFound.back")}
      </Link>
    </>
  )
}
