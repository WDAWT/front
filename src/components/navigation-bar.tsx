import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { LanguageButton, ThemeButton } from "@/components/display-buttons"
import { buttonVariants } from "@/components/ui/button"
import { Wordmark } from "@/components/wordmark"
import { cn } from "@/lib/utils"

/** The bar of a visitor. Lot 3 adds the one of a member. */
export function NavigationBar() {
  const { t } = useTranslation()

  return (
    <header className="grid h-15.5 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b bg-card px-2.5 md:h-17 md:gap-4 md:px-7">
      <nav className="flex items-center md:gap-1.5">
        <Link to="/login" className={cn(buttonVariants(), "max-md:px-3")}>
          {t("nav.logIn")}
        </Link>
        {/* Both do not fit on a phone. The login page leads to this one too. */}
        <Link
          to="/register"
          className={cn(buttonVariants({ variant: "ghost" }), "max-md:hidden")}
        >
          {t("nav.signUp")}
        </Link>
      </nav>
      <Wordmark />
      <div className="flex items-center justify-end md:gap-1.5">
        <LanguageButton />
        <ThemeButton />
      </div>
    </header>
  )
}
