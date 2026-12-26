import {
  CalendarDaysIcon,
  DumbbellIcon,
  HeartPulseIcon,
  PillIcon,
  PlusIcon,
  UtensilsIcon,
} from "lucide-react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLink,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ADD_LINK, onPage } from "@/lib/opened"

/** Leads to the forms of your profile. */
export function CreateMenu() {
  const { t } = useTranslation()
  const { pathname } = useLocation()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button className="max-md:px-3.5" />}>
        <PlusIcon />
        {t("common.create")}
      </DropdownMenuTrigger>
      {/* The date above makes the button fall on half a pixel. */}
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="mt-[-0.5px] w-58"
      >
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/meals", pathname)} />}
        >
          <UtensilsIcon />
          {t("home.createMeal")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/workouts", pathname)} />}
        >
          <DumbbellIcon />
          {t("home.createWorkout")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/days", pathname)} />}
        >
          <CalendarDaysIcon />
          {t("home.createDay")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me", pathname)} />}
        >
          <PillIcon />
          {t("home.createSupplement")}
        </DropdownMenuLink>
        <DropdownMenuLink
          render={<Link {...onPage(ADD_LINK, "/me/health", pathname)} />}
        >
          <HeartPulseIcon />
          {t("home.fillHealth")}
        </DropdownMenuLink>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
