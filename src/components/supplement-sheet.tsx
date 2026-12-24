import { ExternalLinkIcon } from "lucide-react"
import { useTranslation } from "react-i18next"

import type { Supplement } from "@/api/members"
import { AffiliateCode } from "@/components/affiliate-code"
import { SupplementPhoto } from "@/components/supplement-photo"
import { buttonVariants } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Drawer, DrawerContent } from "@/components/ui/drawer"
import { WeekRack } from "@/components/week-rack"
import { doseAmount, doseFrequency } from "@/lib/dose"
import { useOpenSupplement } from "@/lib/open-supplement"
import { shopOf } from "@/lib/shop"
import { useIsPhone } from "@/lib/use-is-phone"
import { cn } from "@/lib/utils"

/** Opens above a profile when its address asks for one of its supplements. */
export function SupplementSheet({
  supplements,
}: {
  supplements: Supplement[]
}) {
  const isPhone = useIsPhone()
  const { isOpen, supplement, close } = useOpenSupplement(supplements)
  const content = supplement && <Details supplement={supplement} />

  return isPhone ? (
    <Drawer open={isOpen} onOpenChange={close}>
      <DrawerContent>{content}</DrawerContent>
    </Drawer>
  ) : (
    <Dialog open={isOpen} onOpenChange={close}>
      <DialogContent className="max-w-220">{content}</DialogContent>
    </Dialog>
  )
}

/** Two columns on a computer. On a phone they become one, in another order: hence the `order`. */
function Details({ supplement }: { supplement: Supplement }) {
  const { t, i18n } = useTranslation()
  const { strength, timing, description, affiliate_code: code } = supplement
  const shop = shopOf(supplement.purchase_url)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4.5 overflow-y-auto pb-5.5 md:grid md:grid-cols-[340px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)] md:gap-0 md:overflow-visible md:pb-0">
      <div className="contents md:flex md:flex-col md:gap-3 md:overflow-y-auto md:py-5 md:pl-5">
        <SupplementPhoto
          url={supplement.image_url}
          className="h-52.5 shrink-0 md:aspect-4/3 md:h-auto md:rounded-tile"
          iconClassName="size-18 stroke-[1.1]"
        />
        <div className="order-3 mx-4.5 grid shrink-0 grid-cols-[auto_1fr] items-center gap-3.5 rounded-tile bg-muted px-4 py-3.5 md:mx-0 md:grid-cols-1 md:p-4.5">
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
      <div className="contents md:flex md:min-w-0 md:flex-col md:gap-5.5 md:overflow-y-auto md:px-8 md:pt-7.5 md:pb-7">
        <div className="order-1 mx-4.5 shrink-0 wrap-anywhere md:mx-0 md:pr-11">
          <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
            {supplement.name}
          </DialogTitle>
          {strength && <p className="text-muted-foreground">{strength}</p>}
        </div>
        {(timing || description) && (
          <dl className="order-4 mx-4.5 grid shrink-0 grid-cols-[84px_minmax(0,1fr)] gap-x-4 gap-y-2.5 md:mx-0 md:grid-cols-[112px_minmax(0,1fr)]">
            {timing && <Fact term={t("supplement.when")}>{timing}</Fact>}
            {description && (
              <Fact term={t("supplement.description")}>{description}</Fact>
            )}
          </dl>
        )}
        {(shop || code) && (
          <div className="order-4 mx-4.5 flex shrink-0 flex-wrap gap-2.5 md:mx-0 md:mt-auto">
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
      </div>
    </div>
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
