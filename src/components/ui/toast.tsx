import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { CheckIcon, CircleAlertIcon } from "lucide-react"
import type { ReactNode } from "react"

const toasts = ToastPrimitive.createToastManager()

/** Says that something is done. */
export function showToast(message: string): void {
  toasts.add({ title: message })
}

/** Says that something failed, when no field is to blame. Screen readers read it at once. */
export function showErrorToast(message: string): void {
  toasts.add({ title: message, type: "error", priority: "high" })
}

/** Goes around the site: the functions above work from anywhere. */
export function ToastProvider({ children }: { children: ReactNode }) {
  return (
    <ToastPrimitive.Provider toastManager={toasts} timeout={4_000}>
      {children}
      <ToastPrimitive.Portal>
        <ToastPrimitive.Viewport className="fixed right-4 bottom-4 z-60 flex max-w-[calc(100vw-2rem)] flex-col items-end gap-3 md:right-6 md:bottom-6">
          <Toasts />
        </ToastPrimitive.Viewport>
      </ToastPrimitive.Portal>
    </ToastPrimitive.Provider>
  )
}

function Toasts() {
  const { toasts } = ToastPrimitive.useToastManager()

  return toasts.map((toast) => (
    <ToastPrimitive.Root
      key={toast.id}
      toast={toast}
      className="rounded-[14px] bg-foreground py-3 pr-3.5 pl-4.5 font-semibold text-background shadow-lift transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0"
    >
      <ToastPrimitive.Content className="flex items-center gap-3">
        {toast.type === "error" ? (
          <CircleAlertIcon className="shrink-0" />
        ) : (
          <CheckIcon className="shrink-0" />
        )}
        <ToastPrimitive.Title />
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  ))
}
