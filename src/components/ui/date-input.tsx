import { CalendarIcon } from "@/components/icons"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/**
 * The field of the browser, which knows how its owner writes a date, and has its own calendar.
 * Its value is a day of the API, or nothing while it is not complete.
 */
export function DateInput({
  className,
  ...props
}: Omit<Parameters<typeof Input>[0], "type">) {
  return (
    <div className="relative">
      <Input
        type="date"
        className={cn(
          // Without the spaces that Chromium adds around each part of the date.
          "appearance-none [&::-webkit-datetime-edit]:p-0 [&::-webkit-datetime-edit-day-field]:p-0 [&::-webkit-datetime-edit-month-field]:p-0 [&::-webkit-datetime-edit-year-field]:p-0",
          // The button of the browser stays there, under the icon.
          "[&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-y-0 [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-11 [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:p-0 [&::-webkit-calendar-picker-indicator]:opacity-0",
          className
        )}
        {...props}
      />
      {/* Firefox draws its own, and cannot hide it. */}
      <CalendarIcon className="pointer-events-none absolute inset-y-0 right-3.25 my-auto hidden text-muted-foreground supports-[selector(::-webkit-calendar-picker-indicator)]:block" />
    </div>
  )
}
