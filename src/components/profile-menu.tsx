import {
  CalendarDaysIcon,
  ChartLineIcon,
  ChevronDownIcon,
  DumbbellIcon,
  HeartPulseIcon,
  HouseIcon,
  LanguagesIcon,
  LightbulbIcon,
  LogOutIcon,
  PencilIcon,
  PillIcon,
  UserIcon,
  UtensilsIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { useMe } from "@/api/me"
import { chooseLanguage } from "@/api/restock-emails"
import { logOut } from "@/api/session"
import { Avatar } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLink,
  DropdownMenuSegment,
  DropdownMenuSegments,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ADD_LINK, onPage } from "@/lib/opened"

/** The avatar of the bar. Without an answer about the member, the menu still works. */
export function ProfileMenu() {
  const { t, i18n } = useTranslation()
  const { data: me } = useMe()
  const { pathname } = useLocation()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t("nav.openMenu")}
        className="flex min-h-11 items-center gap-1.5 rounded-full py-0.5 pr-2 pl-0.5 hover:bg-muted"
      >
        <Avatar user={me} />
        <ChevronDownIcon className="size-4 text-muted-foreground" />
      </DropdownMenuTrigger>
      {/* The avatar falls on half a pixel of the bar, and the menu 10px below it: 5px on a phone. */}
      <DropdownMenuContent
        sideOffset={10}
        className="mt-[-5px] w-75 md:mt-[-0.5px] md:w-72"
      >
        <DropdownMenuGroup>
          {me && (
            <DropdownMenuLabel className="flex items-center gap-3 px-2.5 pt-2.5 pb-3.5">
              <Avatar user={me} />
              <div className="min-w-0 wrap-anywhere">
                <b className="block font-strong">{me.username}</b>
                <span className="text-hint text-muted-foreground">
                  {me.email}
                </span>
              </div>
            </DropdownMenuLabel>
          )}
          <DropdownMenuLink render={<Link to="/" />}>
            <HouseIcon />
            {t("nav.home")}
          </DropdownMenuLink>
          <DropdownMenuLink render={<Link to="/me" />}>
            <UserIcon />
            {t("nav.viewProfile")}
          </DropdownMenuLink>
          <DropdownMenuLink render={<Link to="/settings" />}>
            <PencilIcon />
            {t("nav.editProfile")}
          </DropdownMenuLink>
          <DropdownMenuLink render={<Link to="/me/progress" />}>
            <ChartLineIcon />
            {t("nav.myProgress")}
          </DropdownMenuLink>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me", pathname)} />}
        >
          <PillIcon />
          {t("nav.addSupplement")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/meals", pathname)} />}
        >
          <UtensilsIcon />
          {t("nav.createMeal")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/workouts", pathname)} />}
        >
          <DumbbellIcon />
          {t("nav.createWorkout")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/days", pathname)} />}
        >
          <CalendarDaysIcon />
          {t("nav.createDay")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/health", pathname)} />}
        >
          <HeartPulseIcon />
          {t("nav.fillHealth")}
        </DropdownMenuLink>
        <DropdownMenuSeparator />
        <DropdownMenuLink render={<Link to="/feedback" />}>
          <LightbulbIcon />
          {t("nav.feedback")}
        </DropdownMenuLink>
        <DropdownMenuSeparator />
        <div className="flex items-center justify-between gap-3 py-1 pr-1.5 pl-2.5 font-medium">
          <span className="flex items-center gap-3">
            <LanguagesIcon className="text-muted-foreground" />
            {t("nav.language")}
          </span>
          <DropdownMenuSegments
            aria-label={t("nav.changeLanguage")}
            value={i18n.language}
            onValueChange={chooseLanguage}
          >
            <DropdownMenuSegment value="fr">FR</DropdownMenuSegment>
            <DropdownMenuSegment value="en">EN</DropdownMenuSegment>
          </DropdownMenuSegments>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void logOut()}>
          <LogOutIcon />
          {t("nav.logOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
