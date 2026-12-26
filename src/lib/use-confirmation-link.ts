import { useState, type MouseEvent } from "react"
import { useTranslation } from "react-i18next"

import { ApiError } from "@/api/client"
import { askToConfirmEmail } from "@/api/emails"
import { refreshMe } from "@/api/me"
import { showErrorToast } from "@/components/ui/toast"
import { errorKey } from "@/lib/errors"

/** A button that sends another link to confirm the address. When it fails, a toast says why. */
export function useConfirmationLink(onSent: () => void) {
  const { t } = useTranslation()
  const [isPending, setIsPending] = useState(false)

  async function send() {
    setIsPending(true)
    try {
      await askToConfirmEmail()
      onSent()
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      // Confirmed on another device.
      if (error instanceof ApiError && error.code === "email_verified") {
        await refreshMe()
      }
    } finally {
      setIsPending(false)
    }
  }

  return {
    isPending,
    // A double click asks for one link: there are only a few an hour.
    onClick: ({ detail }: MouseEvent) => {
      if (detail < 2) void send()
    },
  }
}
