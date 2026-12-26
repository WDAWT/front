import { BellIcon, CheckIcon, ExternalLinkIcon, Trash2Icon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { Link, useLocation } from "react-router"

import { isOutdated } from "@/api/client"
import { useMe } from "@/api/me"
import { useMySupplements } from "@/api/my-supplements"
import {
  deleteNotification,
  markAllRead,
  markRead,
  refreshNotifications,
  useNotifications,
  type Notification,
} from "@/api/notifications"
import { AffiliateCode } from "@/components/affiliate-code"
import { LoadError } from "@/components/load-error"
import { TurnOnReminders } from "@/components/turn-on-reminders"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { showErrorToast } from "@/components/ui/toast"
import { today } from "@/lib/dates"
import { errorKey } from "@/lib/errors"
import { ageOf, badgeOf, textsOf } from "@/lib/notification"
import { onMyPage, sheetLink } from "@/lib/opened"
import { shopOf } from "@/lib/shop"
import { cn } from "@/lib/utils"

/** The bell of the bar, with the number of unread notifications, and their list. */
export function NotificationBell() {
  const { t } = useTranslation()
  const notifications = useNotifications()
  const [isOpen, setIsOpen] = useState(false)
  const unread = notifications.data?.unread ?? 0
  const badge = badgeOf(unread)

  return (
    <Popover
      open={isOpen}
      onOpenChange={(isOpen) => {
        setIsOpen(isOpen)
        if (isOpen) void notifications.refetch()
      }}
    >
      <PopoverTrigger
        aria-label={t("notifications.bell", { count: unread })}
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
      >
        <BellIcon />
        {badge && (
          <span className="absolute top-0.75 right-0.75 h-5 min-w-5 rounded-full border-2 border-card bg-primary px-0.75 text-center text-[11.5px] leading-4 font-bold text-primary-foreground">
            {badge}
          </span>
        )}
      </PopoverTrigger>
      {/* At the same height as the profile menu. */}
      <PopoverContent
        sideOffset={10}
        className="mt-[-5px] w-[calc(100vw-20px)] md:mt-[-0.5px] md:w-105"
      >
        <div className="flex items-center justify-between gap-3 pt-3.5 pr-2.5 pb-2.5 pl-4.5">
          <PopoverTitle className="text-heading font-strong">
            {t("notifications.title")}
          </PopoverTitle>
          {unread > 0 && <MarkAllRead />}
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-contain border-t">
          <List
            notifications={notifications}
            onLeave={() => setIsOpen(false)}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** Says why it failed. What is not there any more goes away from the list. */
function useAction() {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)

  async function run(action: () => Promise<void>) {
    setIsPending(true)
    try {
      await action()
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      if (isOutdated(error)) await refreshNotifications()
    } finally {
      setIsPending(false)
    }
  }

  return { isPending, run }
}

function MarkAllRead() {
  const { t } = useTranslation()
  const { isPending, run } = useAction()

  return (
    <Button
      variant="link"
      size="sm"
      isPending={isPending}
      onClick={() => void run(markAllRead)}
    >
      {t("notifications.markAllRead")}
    </Button>
  )
}

type ListProps = {
  notifications: ReturnType<typeof useNotifications>
  onLeave: () => void
}

function List({ notifications, onLeave }: ListProps) {
  const { t, i18n } = useTranslation()
  // Only to write the reminders again in another language than French.
  const supplements = useMySupplements({ enabled: i18n.language !== "fr" })
  const names = new Map(supplements.data?.map(({ id, name }) => [id, name]))

  if (notifications.isPending || supplements.isLoading) return <ListSkeleton />
  return (
    <>
      {notifications.isError && !notifications.isFetchNextPageError && (
        <LoadError
          error={notifications.error}
          onRetry={() => void notifications.refetch()}
          className="p-4.5"
        />
      )}
      {notifications.data?.items.length === 0 && <Empty />}
      {notifications.data?.items.map((notification) => (
        <Item
          key={notification.id}
          notification={notification}
          supplementName={names.get(notification.supplement_id ?? "")}
          onLeave={onLeave}
        />
      ))}
      {notifications.hasNextPage && (
        <div className="flex justify-center border-t p-2.5">
          {notifications.isFetchNextPageError && !notifications.isFetching ? (
            <LoadError
              error={notifications.error}
              onRetry={() => void notifications.fetchNextPage()}
            />
          ) : (
            <Button
              variant="link"
              size="sm"
              isPending={notifications.isFetchingNextPage}
              onClick={() => void notifications.fetchNextPage()}
            >
              {t("common.showMore")}
            </Button>
          )}
        </div>
      )}
    </>
  )
}

type ItemProps = {
  notification: Notification
  supplementName?: string
  /** It leads to another page. */
  onLeave: () => void
}

function Item({ notification, supplementName, onLeave }: ItemProps) {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const reading = useAction()
  const deleting = useAction()
  const {
    id,
    supplement_id: supplementId,
    purchase_url: purchaseUrl,
    affiliate_code: code,
  } = notification
  const isUnread = notification.read_at === null
  const { title, description, lang } = textsOf(
    notification,
    supplementName,
    i18n
  )
  const hasShop = shopOf(purchaseUrl) !== undefined

  const text = (
    <span lang={lang} className="block wrap-anywhere">
      <b
        className={cn(
          "underline-offset-3 group-hover:underline",
          isUnread ? "font-strong" : "font-medium"
        )}
      >
        {title}
      </b>
      <span className="block text-sm text-muted-foreground">{description}</span>
    </span>
  )

  return (
    <Row isUnread={isUnread}>
      {supplementId ? (
        <Link
          {...onMyPage(sheetLink(supplementId, "stock"), "/me", pathname)}
          onClick={() => {
            onLeave()
            if (isUnread) void reading.run(() => markRead(id))
          }}
          className="group self-start rounded-md"
        >
          {text}
        </Link>
      ) : (
        text
      )}
      <div className="flex flex-col items-end">
        <time
          dateTime={notification.created_at}
          className="block pt-px text-sm whitespace-nowrap text-muted-foreground"
        >
          {ageOf(notification.created_at, today(), i18n)}
        </time>
        <div className="-mr-2.25 flex">
          {isUnread && (
            <Tool
              label={t("notifications.markRead")}
              isPending={reading.isPending}
              onClick={() => void reading.run(() => markRead(id))}
            >
              <CheckIcon />
            </Tool>
          )}
          <Tool
            label={t("common.delete")}
            isPending={deleting.isPending}
            onClick={() => void deleting.run(() => deleteNotification(id))}
          >
            <Trash2Icon />
          </Tool>
        </div>
      </div>
      {isUnread && (hasShop || code) && (
        <Actions>
          {hasShop && (
            <a
              href={purchaseUrl!}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "link", size: "sm" }),
                "-ml-2.5 [&_svg]:size-3.75"
              )}
            >
              {t("notifications.buyAgain")}
              <ExternalLinkIcon />
            </a>
          )}
          {code && (
            <AffiliateCode
              code={code}
              className="min-h-9 gap-2 px-2.75 text-hint leading-normal"
            />
          )}
        </Actions>
      )}
    </Row>
  )
}

function Empty() {
  const { t } = useTranslation()
  const { data: me } = useMe()
  const isOn = me?.restock_reminders_enabled

  return (
    <Row>
      <div>
        <b className="font-medium">{t("notifications.emptyTitle")}</b>
        {me && (
          <p className="text-sm text-muted-foreground">
            {t(
              isOn
                ? "notifications.emptyRemindersOn"
                : "notifications.emptyRemindersOff"
            )}
          </p>
        )}
      </div>
      {isOn === false && (
        <Actions>
          <TurnOnReminders className="-ml-2.5" />
        </Actions>
      )}
    </Row>
  )
}

function ListSkeleton() {
  return (
    <div aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <Row key={index}>
          <div>
            <Skeleton className="my-1 h-3.5 w-1/2" />
            <Skeleton className="my-2 h-3 w-full" />
            <Skeleton className="my-2 h-3 w-2/3" />
          </div>
        </Row>
      ))}
    </div>
  )
}

/** A dot, a text, and what goes on its right. */
function Row({
  isUnread = false,
  children,
}: {
  isUnread?: boolean
  children: ReactNode
}) {
  return (
    <article className="grid grid-cols-[8px_minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 pt-3.5 pr-4.5 pb-3 pl-3.5 not-first:border-t">
      <span
        className={cn("mt-1.75 size-2 rounded-full", isUnread && "bg-primary")}
      />
      {children}
    </article>
  )
}

/** Below the text. */
function Actions({ children }: { children: ReactNode }) {
  return (
    <div className="col-span-2 col-start-2 flex flex-wrap items-center gap-x-1.5 gap-y-1">
      {children}
    </div>
  )
}

function Tool({
  label,
  isPending,
  onClick,
  children,
}: {
  label: string
  isPending: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      isPending={isPending}
      onClick={onClick}
      className="size-10 rounded-[9px] text-muted-foreground md:size-9 [&_svg]:size-4.25"
    >
      {children}
    </Button>
  )
}
