import { CalendarDaysIcon, PillIcon, UtensilsIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { components } from "@/api/schema"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { formatNumber } from "@/lib/numbers"
import { cn } from "@/lib/utils"

const cardClassName =
  "flex items-center gap-3 rounded-card border bg-card px-2.5 pt-5.5 pb-4.5 max-md:h-full max-md:flex-col md:gap-3.5 md:p-3.5"
const avatarClassName = "size-19 text-[26px] md:size-13 md:text-[18px]"

type MemberCardProps = {
  user: components["schemas"]["UserSummary"]
  /** The member who looks at the page. */
  isMe: boolean
}

export function MemberCard({ user, isMe }: MemberCardProps) {
  const { t } = useTranslation()
  const {
    supplements_count: supplements,
    meals_count: meals,
    diet_days_count: days,
  } = user

  return (
    <Link
      to={isMe ? "/me" : `/users/${user.id}`}
      className={cn(cardClassName, "hover:border-pill-soft")}
    >
      <Avatar user={user} className={avatarClassName} />
      <span className="grid max-w-full min-w-0 gap-0.75 max-md:justify-items-center">
        <span className="flex max-w-full min-w-0 items-center gap-1.5 text-lg font-strong max-md:text-[16px] md:gap-2">
          <span className="truncate">{user.username}</span>
          {isMe && <Badge>{t("members.you")}</Badge>}
        </span>
        <span className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-sm leading-[1.45] text-muted-foreground tabular-nums max-md:justify-center md:gap-x-3 [&_svg]:size-3.75">
          <Count
            icon={<PillIcon />}
            count={supplements}
            text={t("members.supplements", { count: supplements })}
          />
          {meals > 0 && (
            <Count
              icon={<UtensilsIcon />}
              count={meals}
              text={t("members.meals", { count: meals })}
            />
          )}
          {days > 0 && (
            <Count
              icon={<CalendarDaysIcon />}
              count={days}
              text={t("members.days", { count: days })}
            />
          )}
        </span>
      </span>
    </Link>
  )
}

type CountProps = {
  icon: ReactNode
  count: number
  /** For those who cannot see the icon: « 7 compléments ». */
  text: string
}

function Count({ icon, count, text }: CountProps) {
  const { i18n } = useTranslation()

  return (
    <span className="relative inline-flex items-center gap-1.25">
      {icon}
      <span aria-hidden="true">{formatNumber(count, i18n.language)}</span>
      <span className="sr-only">{text}</span>
    </span>
  )
}

export function MemberCardSkeleton() {
  return (
    <div className={cardClassName}>
      <Skeleton className={cn(avatarClassName, "rounded-full")} />
      <div className="grid gap-2 max-md:justify-items-center">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  )
}
