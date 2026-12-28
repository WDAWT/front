import type { ComponentProps } from "react"
import { useTranslation } from "react-i18next"

import { Select } from "@/components/ui/select"
import { MUSCLES, type Muscle } from "@/lib/exercise"

type MuscleSelectProps = Omit<
  ComponentProps<typeof Select>,
  "value" | "onChange" | "onValueChange" | "children"
> & {
  value: Muscle | null
  onChange: (muscle: Muscle | null) => void
  /** What stands for none. */
  none: string
}

export function MuscleSelect({
  value,
  onChange,
  none,
  ...props
}: MuscleSelectProps) {
  const { t } = useTranslation()

  return (
    <Select
      isCompact
      value={value ?? ""}
      onValueChange={(muscle) => onChange((muscle as Muscle) || null)}
      {...props}
    >
      <option value="">{none}</option>
      {MUSCLES.map((muscle) => (
        <option key={muscle} value={muscle}>
          {t(`muscle.${muscle}`)}
        </option>
      ))}
    </Select>
  )
}
