import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { editMe, type Me } from "@/api/me"
import { showErrorToast } from "@/components/ui/toast"

import { errorKey } from "./errors"

type MySettings = Pick<
  Me,
  "restock_reminders_enabled" | "health_frequency" | "health_shared"
>

/** A setting of the profile. */
export function useMySetting<Name extends keyof MySettings>(
  name: Name,
  saved: MySettings[Name]
) {
  return useSetting(saved, (value) => editMe({ [name]: value }))
}

/**
 * A setting of the member that applies at once. Until the API answers, it is already what was
 * asked. When this fails, a toast says why and it comes back. When several choices follow each
 * other, the last one wins.
 */
export function useSetting<Value>(
  saved: Value,
  send: (value: Value) => Promise<unknown>
) {
  const { t } = useTranslation()
  const [asked, setAsked] = useState<{ value: Value }>()
  const last = useRef<{ value: Value }>(undefined)
  const sent = useRef(Promise.resolve())

  /** Says if the API has it, and if nothing else was asked since. */
  async function save(value: Value): Promise<boolean> {
    const mine = { value }
    last.current = mine
    setAsked(mine)
    const isLast = () => last.current === mine
    // One at a time: the last choice is the last one that the API hears.
    const sending = sent.current.then(async () => {
      if (isLast()) await send(value)
    })
    sent.current = sending.catch(() => {})
    try {
      await sending
      return isLast()
    } catch (error) {
      if (isLast()) showErrorToast(t(errorKey(error)))
      return false
    } finally {
      if (isLast()) setAsked(undefined)
    }
  }

  return {
    value: asked ? asked.value : saved,
    isSaving: asked !== undefined,
    save,
  }
}
