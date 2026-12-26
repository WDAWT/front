import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { buttonVariants } from "@/components/ui/button"

/** Then to the page that was asked for. */
export function BackToLogIn() {
  const { t } = useTranslation()
  const { search } = useLocation()

  return (
    <Link
      to={{ pathname: "/login", search }}
      className={buttonVariants({ variant: "link-quiet", size: "sm" })}
    >
      {t("auth.backToLogIn")}
    </Link>
  )
}
