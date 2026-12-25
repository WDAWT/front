import { PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { useTranslation } from "react-i18next"

import { useMyFoods, type Food } from "@/api/foods"
import { useMyMeals } from "@/api/my-meals"
import { DeleteFood, type FoodToDelete } from "@/components/delete-food"
import { FoodForm } from "@/components/food-form"
import { LoadError } from "@/components/load-error"
import { NumberCell, NumberHead } from "@/components/nutrition-table"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableHead } from "@/components/ui/table"
import { mealsWithFood } from "@/lib/meal"
import { energyText, gramsFigure, NUTRIENTS } from "@/lib/nutrition"
import type { SetBack } from "@/lib/opened"
import { cn } from "@/lib/utils"

type MyFoodsProps = {
  isOpen: boolean
  onClose: (reason: string) => void
  /** The form is a step above the list. */
  setBack: SetBack
  /** Says if something would be lost by leaving. Must stay the same function. */
  onChange: (hasChanges: boolean) => void
  /** What opens above it. */
  children?: ReactNode
}

/** Those that the member created: a list, and the form of one of them in its place. */
export function MyFoods({
  isOpen,
  onClose,
  setBack,
  onChange,
  children,
}: MyFoodsProps) {
  const [step, setStep] = useState<Food | "add">()

  function showList() {
    flushSync(() => setStep(undefined))
    // The button that opened the form has it back.
    const id = step === "add" ? ADD_ID : step && editId(step)
    if (id) document.getElementById(id)?.focus()
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(_, { reason }) => onClose(reason)}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) setStep(undefined)
      }}
    >
      <DialogContent
        isFull={step !== undefined}
        className={step ? "md:max-w-180" : "md:max-w-220"}
      >
        {step ? (
          <FoodForm
            food={step === "add" ? undefined : step}
            setBack={setBack}
            onChange={onChange}
            onBack={showList}
            onSaved={showList}
          />
        ) : (
          <List onAdd={() => setStep("add")} onEdit={setStep} />
        )}
        {children}
      </DialogContent>
    </Dialog>
  )
}

const ADD_ID = "add-food"
const editId = ({ id }: Pick<Food, "id">) => `edit-food-${id}`
const deleteId = ({ id }: Pick<Food, "id">) => `delete-food-${id}`

type ListProps = { onAdd: () => void; onEdit: (food: Food) => void }

function List({ onAdd, onEdit }: ListProps) {
  const { t } = useTranslation()
  const { data: foods, error, refetch } = useMyFoods()
  const { data: meals = [] } = useMyMeals()
  const [deleting, setDeleting] = useState<FoodToDelete>()

  function askToDelete({ id, name }: Food) {
    setDeleting({
      id,
      name,
      meals: mealsWithFood(meals, id).map((meal) => meal.name),
    })
  }

  return (
    <>
      <div className="grid min-h-0 content-start gap-5 overflow-y-auto px-4.5 pt-5.5 pb-5 md:gap-6 md:px-7 md:pt-7 md:pb-6.5">
        <div className="pr-12">
          <DialogTitle className="text-2xl font-bold max-md:text-[22px]">
            {t("food.listTitle")}
          </DialogTitle>
          <p className="mt-1.5 text-muted-foreground">{t("food.listHint")}</p>
        </div>
        {error && <LoadError error={error} onRetry={() => void refetch()} />}
        {!foods && !error && (
          <div aria-hidden="true" className="grid gap-3">
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        )}
        {foods?.length === 0 && (
          <p className="text-muted-foreground">{t("food.listEmpty")}</p>
        )}
        {foods && foods.length > 0 && (
          <FoodTable foods={foods} onEdit={onEdit} onDelete={askToDelete} />
        )}
      </div>
      <DialogFooter>
        <Button id={ADD_ID} variant="outline" onClick={onAdd}>
          <PlusIcon />
          {t("food.addTitle")}
        </Button>
      </DialogFooter>
      <DeleteFood
        food={deleting}
        onClose={() => setDeleting(undefined)}
        // The button goes away with its food.
        finalFocus={(id) =>
          document.getElementById(deleteId({ id })) ??
          document.getElementById(ADD_ID)
        }
      />
    </>
  )
}

const iconClassName = "text-muted-foreground [&_svg]:size-4.25"

type FoodTableProps = {
  foods: Food[]
  onEdit: (food: Food) => void
  onDelete: (food: Food) => void
}

/** Their values for 100 g or for 100 ml. */
function FoodTable({ foods, onEdit, onDelete }: FoodTableProps) {
  const { t, i18n } = useTranslation()

  return (
    <Table>
      <thead>
        <tr>
          <TableHead className="w-[28%]">{t("food.listFor")}</TableHead>
          <NumberHead className="w-[12%]">{t("nutrition.energy")}</NumberHead>
          {NUTRIENTS.map((nutrient, index) => (
            <NumberHead
              key={nutrient}
              className={cn("max-md:hidden", index < 2 ? "w-[12%]" : "w-[11%]")}
            >
              {t(`nutrition.${nutrient}`)}
            </NumberHead>
          ))}
          <td className="w-[14%] border-b" />
        </tr>
      </thead>
      <TableBody>
        {foods.map((food) => (
          <tr key={food.id}>
            <th
              scope="row"
              className="py-2 pr-2.5 leading-[1.4] wrap-anywhere *:font-strong"
            >
              <b>{food.name}</b>
            </th>
            <NumberCell>
              {energyText(food.nutrition.energy_kcal, i18n)}
            </NumberCell>
            {NUTRIENTS.map((nutrient) => (
              <NumberCell key={nutrient} className="max-md:hidden">
                {gramsFigure(food.nutrition[nutrient], i18n)}
              </NumberCell>
            ))}
            <td className="text-right whitespace-nowrap *:-mr-2.5">
              <Button
                id={editId(food)}
                variant="ghost"
                size="icon"
                className={iconClassName}
                aria-label={t("food.editNamed", { name: food.name })}
                onClick={() => onEdit(food)}
              >
                <PencilIcon />
              </Button>
              <Button
                id={deleteId(food)}
                variant="ghost"
                size="icon"
                className={iconClassName}
                aria-label={t("food.deleteNamed", { name: food.name })}
                onClick={() => onDelete(food)}
              >
                <Trash2Icon />
              </Button>
            </td>
          </tr>
        ))}
      </TableBody>
    </Table>
  )
}
