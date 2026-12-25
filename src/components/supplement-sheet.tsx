import { ExternalLinkIcon } from "lucide-react"
import type { ReactNode } from "react"
import { useTranslation } from "react-i18next"

import type { Supplement } from "@/api/members"
import { AffiliateCode } from "@/components/affiliate-code"
import { SupplementPhoto } from "@/components/supplement-photo"
import { buttonVariants } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs"
import { WeekRack } from "@/components/week-rack"
import { doseAmount, doseFrequency } from "@/lib/dose"
import type { SheetTab } from "@/lib/opened"
import { shopOf } from "@/lib/shop"
import { useIsPhone } from "@/lib/use-is-phone"
import { cn } from "@/lib/utils"

type SupplementSheetProps = {
  isOpen: boolean
  /** Still there while the sheet closes. */
  supplement?: Supplement
  onClose: (reason: string) => void
  /** For its owner. */
  owner?: OwnerProps
  /** At the bottom, for its owner or an admin. */
  buttons?: ReactNode
  /** What opens above it. */
  children?: ReactNode
}

type OwnerProps = {
  tab: SheetTab
  onTabChange: (tab: SheetTab) => void
  /** What the second tab holds. */
  stock: ReactNode
}

/** Opens above a profile: a window on a computer, from the bottom on a phone. */
export function SupplementSheet({
  isOpen,
  supplement,
  onClose,
  owner,
  buttons,
  children,
}: SupplementSheetProps) {
  const isPhone = useIsPhone()
  const onOpenChange = (_: boolean, { reason }: { reason: string }) =>
    onClose(reason)
  const content = supplement && (
    <>
      <Details supplement={supplement} owner={owner} />
      {buttons && <DialogFooter>{buttons}</DialogFooter>}
      {children}
    </>
  )

  return isPhone ? (
    <Drawer open={isOpen} onOpenChange={onOpenChange}>
      <DrawerContent>{content}</DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-220">{content}</DialogContent>
    </Dialog>
  )
}

/** Two columns on a computer. On a phone they become one, in another order: hence the `order`. */
const mainClassName =
  "contents md:flex md:min-w-0 md:flex-col md:gap-5.5 md:overflow-y-auto md:px-8 md:pt-7.5 md:pb-7"
const panelClassName =
  "order-4 mx-4.5 flex shrink-0 grow flex-col gap-4.5 empty:hidden md:mx-0 md:gap-5.5"

function Details({
  supplement,
  owner,
}: {
  supplement: Supplement
  owner?: OwnerProps
}) {
  const { t, i18n } = useTranslation()
  const { strength } = supplement
  // On a phone, the second tab leaves more room to what is left.
  const isStock = owner?.tab === "stock"
  const title = (
    <div className="order-1 mx-4.5 shrink-0 wrap-anywhere md:mx-0 md:pr-11">
      <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
        {supplement.name}
      </DialogTitle>
      {strength && <p className="text-muted-foreground">{strength}</p>}
    </div>
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4.5 overflow-y-auto pb-5.5 md:grid md:grid-cols-[340px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] md:gap-0 md:overflow-visible md:pb-0">
      <div className="contents md:flex md:flex-col md:gap-3 md:overflow-y-auto md:py-5 md:pl-5">
        <SupplementPhoto
          url={supplement.image_url}
          className={cn(
            "h-52.5 shrink-0 md:aspect-4/3 md:h-auto md:rounded-tile",
            isStock && "h-33 max-md:[&_img]:object-[50%_66%]"
          )}
          iconClassName="size-18 stroke-[1.1]"
        />
        <div
          className={cn(
            "order-3 mx-4.5 grid shrink-0 grid-cols-[auto_1fr] items-center gap-3.5 rounded-tile bg-muted px-4 py-3.5 md:mx-0 md:grid-cols-1 md:p-4.5",
            isStock && "max-md:hidden"
          )}
        >
          <WeekRack
            daysPerWeek={supplement.days_per_week}
            intakesPerDay={supplement.intakes_per_day}
            size="lg"
          />
          <p className="text-muted-foreground">
            <b className="block text-lg font-strong text-foreground">
              {doseAmount(supplement, i18n)}
            </b>
            {doseFrequency(supplement, i18n)}
          </p>
        </div>
      </div>
      {owner ? (
        <Tabs
          value={owner.tab}
          onValueChange={owner.onTabChange}
          className={mainClassName}
        >
          {title}
          <TabsList className="order-2 mx-4.5 shrink-0 md:mx-0">
            <TabsTab value={"details" satisfies SheetTab}>
              {t("supplement.tabDetails")}
            </TabsTab>
            <TabsTab value={"stock" satisfies SheetTab}>
              {t("supplement.tabStock")}
            </TabsTab>
          </TabsList>
          <TabsPanel
            value={"details" satisfies SheetTab}
            className={panelClassName}
          >
            <Facts supplement={supplement} />
          </TabsPanel>
          <TabsPanel
            value={"stock" satisfies SheetTab}
            // What is typed there stays when the other tab is open.
            keepMounted
            className={panelClassName}
          >
            {owner.stock}
          </TabsPanel>
        </Tabs>
      ) : (
        <div className={mainClassName}>
          {title}
          <div className={panelClassName}>
            <Facts supplement={supplement} />
          </div>
        </div>
      )}
    </div>
  )
}

function Facts({ supplement }: { supplement: Supplement }) {
  const { t } = useTranslation()
  const { timing, description, affiliate_code: code } = supplement
  const shop = shopOf(supplement.purchase_url)

  return (
    <>
      {(timing || description) && (
        <dl className="grid grid-cols-[84px_minmax(0,1fr)] gap-x-4 gap-y-2.5 md:grid-cols-[112px_minmax(0,1fr)]">
          {timing && <Fact term={t("supplement.when")}>{timing}</Fact>}
          {description && (
            <Fact term={t("supplement.description")}>{description}</Fact>
          )}
        </dl>
      )}
      {(shop || code) && (
        <div className="flex flex-wrap gap-2.5 md:mt-auto">
          {shop && (
            <a
              href={supplement.purchase_url!}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants(),
                "max-w-full shrink max-md:flex-auto"
              )}
            >
              <span className="truncate">
                {t("supplement.buyAt", { shop })}
              </span>
              <ExternalLinkIcon />
            </a>
          )}
          {code && (
            <AffiliateCode
              code={code}
              className="max-md:flex-auto max-md:justify-center"
            />
          )}
        </div>
      )}
    </>
  )
}

function Fact({ term, children }: { term: string; children: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="wrap-anywhere whitespace-pre-line">{children}</dd>
    </>
  )
}
