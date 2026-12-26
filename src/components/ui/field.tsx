import { Field as FieldPrimitive } from "@base-ui/react/field"
import { CircleAlertIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { useTranslation } from "react-i18next"

import { cn } from "@/lib/utils"

type FieldProps = {
  label: string
  isOptional?: boolean
  /** Beside the label: a `Chip`. */
  chip?: ReactNode
  /** Gives way to the error. */
  hint?: string
  error?: string
  /** For an error that is written somewhere else, with more room. */
  isInvalid?: boolean
  /** One `Input`, `Select`, `Textarea` or `NumberField`, which gets the label and the message by itself. */
  children: ReactNode
}

export function Field({
  label,
  isOptional,
  chip,
  hint,
  error,
  isInvalid = error !== undefined,
  children,
}: FieldProps) {
  const { t } = useTranslation()
  const labelElement = (
    <FieldPrimitive.Label className="text-sm font-semibold">
      {label}
      {isOptional && (
        <>
          {" "}
          <span className="font-normal text-muted-foreground">
            {t("common.optional")}
          </span>
        </>
      )}
    </FieldPrimitive.Label>
  )

  return (
    <FieldPrimitive.Root
      data-slot="field"
      invalid={isInvalid}
      className="grid min-w-0 content-start gap-1.75"
    >
      {chip ? (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {labelElement}
          {chip}
        </div>
      ) : (
        labelElement
      )}
      {children}
      {error !== undefined ? (
        <FieldPrimitive.Description render={<ErrorText />}>
          {error}
        </FieldPrimitive.Description>
      ) : (
        hint && (
          <FieldPrimitive.Description className="text-hint text-muted-foreground">
            {hint}
          </FieldPrimitive.Description>
        )
      )}
    </FieldPrimitive.Root>
  )
}

export function ErrorText({
  className,
  children,
  ...props
}: ComponentProps<"p">) {
  return (
    <p
      data-slot="error-text"
      className={cn(
        "flex items-center gap-1.5 text-hint leading-normal font-medium text-destructive",
        className
      )}
      {...props}
    >
      <CircleAlertIcon className="size-3.75 shrink-0" />
      {children}
    </p>
  )
}
