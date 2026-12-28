import { ArrowLeftIcon } from "lucide-react"
import type { MouseEvent } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation, useNavigate } from "react-router"

import { useProfile } from "@/api/members"
import { ignoreSecondClick } from "@/lib/ignore-second-click"
import { useLatest } from "@/lib/use-latest"
import { isStillThere, useVisits } from "@/lib/use-visits"
import { cn } from "@/lib/utils"
import { pageOf, previousPage, type Page } from "@/lib/visits"

type BackLinkProps = {
  /** The page above this one, for someone who comes from nowhere. Without it, there is no way back. */
  parent?: "/" | "/me"
  /** Without it, it goes in the margin above the page. */
  className?: string
}

/** Above the title of a page: an arrow and the name of the page one comes from, as it was. */
export function BackLink({
  parent,
  className = "-mt-5.5 md:-mt-8",
}: BackLinkProps) {
  const navigate = useNavigate()
  const { key } = useLocation()
  const visited = useVisits()
  // The next page takes a moment: until then, the arrow of this one says the same.
  const isShown = visited.visits[visited.index]?.key === key
  const { visits, index } = useLatest(isShown ? visited : undefined) ?? visited
  const previous = previousPage(visits, index)

  const path = previous === undefined ? parent : visits[previous]?.path
  const page = path && pageOf(path)
  if (!page) return null

  function goBack(event: MouseEvent) {
    const isInAnotherTab =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
    if (previous === undefined || isInAnotherTab) return
    // Too far: the link opens the page again.
    if (!isStillThere(previous)) return
    // The same step as the Back button: the page keeps its place.
    event.preventDefault()
    void navigate(previous - index)
  }

  const props = { to: path, onClick: goBack, className }
  return typeof page === "object" ? (
    <BackToMember userId={page.userId} {...props} />
  ) : (
    <Arrow page={page} {...props} />
  )
}

type LinkProps = {
  to: string
  onClick: (event: MouseEvent) => void
  className?: string
}

function Arrow({
  page,
  ...props
}: LinkProps & { page: Exclude<Page, object> }) {
  const { t } = useTranslation()
  return <ArrowTo name={t(`back.${page}`)} {...props} />
}

function BackToMember({ userId, ...props }: LinkProps & { userId: string }) {
  const { data: member } = useProfile(userId)
  return <ArrowTo name={member?.username} {...props} />
}

/** It keeps its height while its name is coming. */
function ArrowTo({
  name,
  to,
  onClick,
  className,
}: LinkProps & { name?: string }) {
  const { t } = useTranslation()

  return (
    <Link
      data-slot="back-link"
      to={to}
      // Only for the page above: nothing comes before it.
      state={{ isStart: true }}
      onClick={onClick}
      // It would be for the arrow of the page before.
      onClickCapture={ignoreSecondClick}
      aria-label={t("back.to", { name: name ?? "" })}
      className={cn(
        "group -ml-2.5 flex min-h-11 w-fit max-w-full items-center gap-1.75 rounded-[9px] pr-3 pl-2.5 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground md:min-h-9",
        className
      )}
    >
      <ArrowLeftIcon className="size-4 shrink-0 transition-[translate] duration-150 group-hover:-translate-x-0.5" />
      <span className="truncate">{name}</span>
    </Link>
  )
}
