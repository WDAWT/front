import { BellIcon, Trash2Icon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { isOutdated, type MySupplement } from "@/api/my-supplements"
import { editMe, useMe } from "@/api/me"
import {
  addRestock,
  deleteRestock,
  refreshStock,
  useRestocks,
  type Restock,
} from "@/api/restocks"
import { LoadError } from "@/components/load-error"
import { PurchaseForm } from "@/components/purchase-form"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import { showErrorToast, showToast } from "@/components/ui/toast"
import { longDate, today } from "@/lib/dates"
import { amountOf } from "@/lib/dose"
import { errorKey } from "@/lib/errors"
import { stockAmount, stockCountdown, stockLevel } from "@/lib/stock"
import { cn } from "@/lib/utils"

type StockTabProps = {
  supplement: MySupplement
  /** Says if a purchase that was typed would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
}

/** What is left, until when, and the purchases that it comes from. */
export function StockTab({ supplement, onChange }: StockTabProps) {
  const { t } = useTranslation()
  const restocks = useRestocks(supplement.id)

  return (
    <>
      {supplement.runs_out_on === null ? (
        <p className="text-muted-foreground">{t("stock.first")}</p>
      ) : (
        <Tiles supplement={supplement} runsOutOn={supplement.runs_out_on} />
      )}
      <PurchaseForm
        supplement={supplement}
        lastQuantity={restocks.data?.[0]?.quantity}
        onChange={onChange}
      />
      {restocks.error && (
        <LoadError
          error={restocks.error}
          onRetry={() => void restocks.refetch()}
        />
      )}
      {restocks.isLoading && supplement.runs_out_on !== null && (
        <Purchases>
          <tr>
            <td colSpan={3}>
              <Skeleton className="h-4 w-2/3" />
            </td>
          </tr>
        </Purchases>
      )}
      {restocks.data && restocks.data.length > 0 && (
        <Purchases>
          {restocks.data.map((restock) => (
            <Purchase
              key={restock.id}
              restock={restock}
              supplement={supplement}
            />
          ))}
        </Purchases>
      )}
      <Reminder />
    </>
  )
}

function Tiles({
  supplement,
  runsOutOn,
}: {
  supplement: MySupplement
  runsOutOn: string
}) {
  const { t, i18n } = useTranslation()
  const now = today()
  const level = stockLevel(supplement, now)

  return (
    <div className="grid grid-cols-2 gap-3">
      <Tile
        title={t("stock.youHaveLeft")}
        figure={stockAmount(supplement, i18n)}
        text={t("stock.estimatedToday")}
      />
      <Tile
        title={t("stock.runsOutOn")}
        figure={longDate(runsOutOn, i18n.language, now)}
        text={stockCountdown(runsOutOn, now, i18n)}
        className={cn(
          level === "low" &&
            "bg-warning text-warning-foreground *:text-warning-foreground",
          level === "out" &&
            "bg-danger text-danger-foreground *:text-danger-foreground"
        )}
      />
    </div>
  )
}

type TileProps = {
  title: string
  figure: string
  text: string
  className?: string
}

function Tile({ title, figure, text, className }: TileProps) {
  return (
    <div
      className={cn(
        "min-w-0 rounded-tile bg-muted p-3.5 md:px-4.5 md:py-4",
        className
      )}
    >
      <span className="text-sm text-muted-foreground">{title}</span>
      <strong className="my-0.5 block text-figure font-bold wrap-anywhere max-md:text-[19px]">
        {figure}
      </strong>
      <span className="text-sm text-muted-foreground">{text}</span>
    </div>
  )
}

function Purchases({ children }: { children: ReactNode }) {
  const { t } = useTranslation()

  return (
    <Table>
      <thead>
        <tr>
          <TableHead className="w-[48%]">{t("stock.boughtOn")}</TableHead>
          <TableHead className="w-[38%]">{t("stock.quantity")}</TableHead>
          <td className="w-[14%] border-b" />
        </tr>
      </thead>
      <TableBody>{children}</TableBody>
    </Table>
  )
}

/** Deleting one can be undone: it is recorded again. */
function Purchase({
  restock,
  supplement,
}: {
  restock: Restock
  supplement: MySupplement
}) {
  const { t, i18n } = useTranslation()
  const [isPending, setIsPending] = useState(false)
  const { purchased_on, quantity } = restock

  async function remove() {
    setIsPending(true)
    try {
      await deleteRestock(supplement.id, restock.id)
      showToast(t("stock.purchaseDeleted"), {
        label: t("common.undo"),
        onClick: () => void addAgain(),
      })
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      if (isOutdated(error)) await refreshStock(supplement.id)
    } finally {
      setIsPending(false)
    }
  }

  async function addAgain() {
    try {
      await addRestock(supplement.id, { purchased_on, quantity })
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    }
  }

  return (
    <tr>
      <th scope="row">{longDate(purchased_on, i18n.language)}</th>
      <td>{amountOf(quantity, supplement.dose_unit, i18n)}</td>
      <td className="text-right">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("stock.deletePurchase")}
          isPending={isPending}
          onClick={() => void remove()}
          className="-mr-2.5 text-muted-foreground [&_svg]:size-4.25"
        >
          <Trash2Icon />
        </Button>
      </td>
    </tr>
  )
}

/** Says if the bell will warn. Turning it on is only a click away. */
function Reminder() {
  const { t } = useTranslation()
  const me = useMe()
  const [isPending, setIsPending] = useState(false)

  async function turnOn() {
    setIsPending(true)
    try {
      await editMe({ restock_reminders_enabled: true })
    } catch (error) {
      showErrorToast(t(errorKey(error)))
    } finally {
      setIsPending(false)
    }
  }

  if (!me.data) return null
  const isOn = me.data.restock_reminders_enabled
  return (
    <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
      <BellIcon className="shrink-0" />
      {t(isOn ? "stock.reminderOn" : "stock.remindersOff")}
      {!isOn && (
        <Button
          variant="link"
          size="sm"
          isPending={isPending}
          onClick={() => void turnOn()}
          className="ml-auto"
        >
          {t("notifications.turnOnReminders")}
        </Button>
      )}
    </p>
  )
}
