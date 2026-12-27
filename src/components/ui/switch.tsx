import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

import { cn } from "@/lib/utils"

export function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative h-7 w-12 shrink-0 cursor-pointer rounded-full bg-input data-checked:bg-primary data-disabled:cursor-default data-disabled:opacity-45",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="absolute top-0.75 left-0.75 size-5.5 rounded-full bg-knob shadow-[0_1px_3px_rgb(0_0_0/0.3)] data-checked:left-5.75 data-checked:bg-knob-on" />
    </SwitchPrimitive.Root>
  )
}
