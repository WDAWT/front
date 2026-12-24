import { Field as FieldPrimitive } from "@base-ui/react/field"
import { CircleAlertIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import { cn } from "@/lib/utils"

type FieldProps = {
  label: string
  /** Gives way to the error. */
  hint?: string
  error?: string
  /** One `Input`, which gets the label and the message by itself. */
  children: ReactNode
}

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <FieldPrimitive.Root
      data-slot="field"
      invalid={error !== undefined}
      className="grid min-w-0 gap-1.75"
    >
      <FieldPrimitive.Label className="text-sm font-semibold">
        {label}
      </FieldPrimitive.Label>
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
