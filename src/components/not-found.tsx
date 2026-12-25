import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { PageHead } from "@/components/page-head"
import { buttonVariants } from "@/components/ui/button"

type NotFoundProps = {
  title: string
  text: string
}

export function NotFound({ title, text }: NotFoundProps) {
  const { t } = useTranslation()

  return (
    <>
      <PageHead title={title} hint={text} />
      <Link to="/" className={buttonVariants()}>
        {t("notFound.back")}
      </Link>
    </>
  )
}
