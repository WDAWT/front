import { ApiError } from "@/api/client"
import { errors } from "@/locales/fr.json"

type ErrorKey = `errors.${keyof typeof errors}`

/** The text to show for a failure: `t(errorKey(error))`. */
export function errorKey(error: unknown): ErrorKey {
  if (error instanceof ApiError && Object.hasOwn(errors, error.code)) {
    return `errors.${error.code}` as ErrorKey
  }
  return "errors.unknown"
}
