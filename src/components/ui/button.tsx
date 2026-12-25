import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

/** For a link that looks like a button: `<Link className={buttonVariants()}>`. */
export const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        destructive: "bg-destructive text-destructive-foreground",
        outline: "border border-input bg-card text-foreground",
        "outline-destructive": "border border-input bg-card text-destructive",
        ghost: "text-muted-foreground hover:bg-muted",
        link: "text-accent-foreground hover:bg-accent",
        "link-quiet": "text-muted-foreground hover:bg-accent",
      },
      size: {
        default: "min-h-11 px-4.5",
        sm: "min-h-10 gap-1.5 rounded-[9px] px-2.5 text-sm",
        lg: "min-h-12 px-4.5",
        icon: "size-11 rounded-[12px] text-foreground [&_svg]:size-5",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

type ButtonProps = ButtonPrimitive.Props &
  VariantProps<typeof buttonVariants> & {
    /** Waits for an answer: it cannot be used, and keeps its width and the focus. */
    isPending?: boolean
  }

export function Button({
  className,
  variant,
  size,
  isPending = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || isPending}
      focusableWhenDisabled={isPending}
      {...props}
    >
      {isPending ? (
        <>
          <span className="inline-flex items-center gap-2 opacity-0">
            {children}
          </span>
          <Spinner className="absolute" />
        </>
      ) : (
        children
      )}
    </ButtonPrimitive>
  )
}
