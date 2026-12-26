import { Input as InputPrimitive } from "@base-ui/react/input"
import { cva, type VariantProps } from "class-variance-authority"
import { EyeIcon, EyeOffIcon } from "lucide-react"
import { useId, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const inputVariants = cva(
  // Safari on iPhone zooms into a field whose text is smaller than 16px.
  "w-full min-w-0 rounded-lg border border-input bg-card px-3.25 text-foreground placeholder:text-muted-foreground aria-invalid:border-destructive pointer-coarse:text-[16px]",
  {
    variants: { size: { default: "h-11", lg: "h-12" } },
    defaultVariants: { size: "default" },
  }
)

type InputProps = Omit<InputPrimitive.Props, "size"> &
  VariantProps<typeof inputVariants>

export function Input({ className, size, ...props }: InputProps) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        inputVariants({ size }),
        "read-only:border-transparent read-only:bg-muted read-only:text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

/** For a number, with its unit at the end of the field. */
export function UnitInput({
  unit,
  className,
  "aria-describedby": description,
  ...props
}: InputProps & { unit: string }) {
  const unitId = useId()

  return (
    <div className="relative">
      <Input
        className={cn("pr-24", className)}
        aria-describedby={cn(unitId, description)}
        {...props}
      />
      <span
        id={unitId}
        data-slot="unit"
        className="pointer-events-none absolute inset-y-0 right-3.25 flex items-center text-muted-foreground"
      >
        {unit}
      </span>
    </div>
  )
}

/** Its button shows what was typed. */
export function PasswordInput({
  className,
  ...props
}: Omit<InputProps, "type">) {
  const { t } = useTranslation()
  const [isVisible, setIsVisible] = useState(false)

  return (
    <div className="relative">
      <Input
        type={isVisible ? "text" : "password"}
        className={cn("pr-11.5", className)}
        {...props}
      />
      <Button
        variant="ghost"
        size="icon"
        className="absolute inset-y-0 right-0 h-full text-muted-foreground"
        aria-label={t(isVisible ? "auth.hidePassword" : "auth.showPassword")}
        onClick={() => setIsVisible(!isVisible)}
      >
        {isVisible ? <EyeOffIcon /> : <EyeIcon />}
      </Button>
    </div>
  )
}
