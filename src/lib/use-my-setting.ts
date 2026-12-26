import { useState } from "react"
import { useTranslation } from "react-i18next"

import { editMe, type Me } from "@/api/me"
import { showErrorToast } from "@/components/ui/toast"

import { errorKey } from "./errors"

type MySettings = Pick<
  Me,
  "restock_reminders_enabled" | "health_frequency" | "health_shared"
>

/**
 * A setting of the member that applies at once. Until the API answers, it is already what was
 * asked. When this fails, a toast says why and it comes back.
 */
export function useMySetting<Name extends keyof MySettings>(
  name: Name,
  saved: MySettings[Name]
) {
  const { t } = useTranslation()
  const [asked, setAsked] = useState<MySettings[Name]>()

  /** Says if the API has it. */
  async function save(value: MySettings[Name]): Promise<boolean> {
    setAsked(value)
    try {
      await editMe({ [name]: value })
      return true
    } catch (error) {
      showErrorToast(t(errorKey(error)))
      return false
    } finally {
      setAsked(undefined)
    }
  }

  return { value: asked ?? saved, isSaving: asked !== undefined, save }
}
