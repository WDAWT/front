import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import { useSession } from "@/api/session"
import { LanguageButton, ThemeButton } from "@/components/display-buttons"
import { NotificationBell } from "@/components/notification-bell"
import { ProfileMenu } from "@/components/profile-menu"
import { buttonVariants } from "@/components/ui/button"
import { Wordmark } from "@/components/wordmark"
import { JOKE_NAME, useJokeName } from "@/lib/site-name"
import { cn } from "@/lib/utils"

export function NavigationBar() {
  const isMember = useSession() === "member"

  return (
    <header className="grid h-15.5 grid-cols-[1fr_auto_1fr] items-center gap-2 border-b bg-card px-2.5 md:h-17 md:gap-4 md:px-7">
      <nav className="flex items-center md:gap-1.5">
        {isMember ? (
          <>
            <ProfileMenu />
            <NotificationBell />
          </>
        ) : (
          <VisitorLinks />
        )}
      </nav>
      {isMember ? <MemberWordmark /> : <Wordmark />}
      <div className="flex items-center justify-end md:gap-1.5">
        {/* A member changes the language in the menu of the profile. */}
        {!isMember && <LanguageButton className="max-md:px-3" />}
        <ThemeButton />
      </div>
    </header>
  )
}

function MemberWordmark() {
  const { isOn } = useJokeName()
  return <Wordmark name={isOn ? JOKE_NAME : undefined} />
}

function VisitorLinks() {
  const { t } = useTranslation()

  return (
    <>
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
    </>
  )
}
