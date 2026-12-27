import type { MouseEvent } from "react"

/**
 * For `onClickCapture`, on what takes the place of a button. A double click on this button ends
 * there: its second click was not for it.
 */
export function ignoreSecondClick(event: MouseEvent): void {
  if (event.detail < 2) return
  event.preventDefault()
  event.stopPropagation()
}
