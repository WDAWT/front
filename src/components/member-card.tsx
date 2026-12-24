import { useTranslation } from "react-i18next"
import { Link } from "react-router"

import type { components } from "@/api/schema"
import { Avatar } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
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

  return (
    <Link
      to={isMe ? "/me" : `/users/${user.id}`}
      className={cn(cardClassName, "hover:border-pill-soft")}
    >
      <Avatar user={user} className={avatarClassName} />
      <span className="flex max-w-full min-w-0 items-center gap-1.5 text-lg font-strong max-md:text-[16px] md:gap-2">
        <span className="truncate">{user.username}</span>
        {isMe && <Badge>{t("members.you")}</Badge>}
      </span>
    </Link>
  )
}

export function MemberCardSkeleton() {
  return (
    <div className={cardClassName}>
      <Skeleton className={cn(avatarClassName, "rounded-full")} />
      <Skeleton className="h-5 w-24" />
    </div>
  )
}
