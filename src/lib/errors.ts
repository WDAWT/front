import type { TFunction } from "i18next"

import { ApiError } from "@/api/client"
import { errors } from "@/locales/fr.json"

export type ErrorKey = `errors.${keyof typeof errors}`

/** The text to show for a failure: `t(errorKey(error))`. */
export function errorKey(error: unknown): ErrorKey {
  if (error instanceof ApiError && Object.hasOwn(errors, error.code)) {
    return `errors.${error.code}` as ErrorKey
  }
  return "errors.unknown"
}

/** The text of a field with an error. The form keeps its key, so that it follows the language. */
export function textOf(
  error: { message?: string } | undefined,
  t: TFunction
): string | undefined {
  return error?.message && t(error.message as ErrorKey)
}
