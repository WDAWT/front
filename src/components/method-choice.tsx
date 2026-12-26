import { useTranslation } from "react-i18next"

import { TaskGlyph } from "@/components/task-glyph"
import { DialogBody } from "@/components/ui/dialog"
import { Toggle } from "@/components/ui/toggle"
import { capsOfMethod, METHODS, type Method } from "@/lib/task"

type MethodChoiceProps = {
  /** The one of the task, or nothing for a new one. */
  method?: Method
  onChoose: (method: Method) => void
}

/** How a task is done: each method with its drawing and one sentence. */
export function MethodChoice({ method, onChoose }: MethodChoiceProps) {
  const { t } = useTranslation()

  return (
    <DialogBody>
      <div
        role="group"
        aria-label={t("task.methods")}
        className="grid gap-2 md:grid-cols-2 md:gap-2.5"
      >
        {METHODS.map((name) => (
          <Toggle
            key={name}
            variant="card"
            autoFocus={name === (method ?? METHODS[0])}
            pressed={name === method}
            // The one that is already chosen too: it leads back to the task.
            onPressedChange={() => onChoose(name)}
            className="items-center gap-3.5 px-3.5 py-2.75 md:py-3.5"
          >
            <MethodText method={name} />
          </Toggle>
        ))}
      </div>
    </DialogBody>
  )
}

/** Inside a `group`, or not. */
export function MethodText({ method }: { method: Method }) {
  const { t } = useTranslation()

  return (
    <>
      <TaskGlyph caps={capsOfMethod(method)} className="w-10.25" />
      <span className="min-w-0 flex-1">
        <b className="block text-base leading-[1.4] font-strong">
          {t(`task.${method}`)}
        </b>
        <span className="block text-sm leading-[1.45] text-muted-foreground group-data-pressed:text-inherit">
          {t(`task.${method}_hint`)}
        </span>
      </span>
    </>
  )
}
