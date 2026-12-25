import type { ErrorKey } from "./errors"

// The rules of the API (src/domain/model/user.py), to answer without waiting for it. Each function
// gives the message to show, or nothing.

const LABEL = "[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
const EMAIL = new RegExp(
  `^[a-z0-9.!#$%&'*+/=?^_\`{|}~-]+@${LABEL}(?:\\.${LABEL})+$`
)

export function emailError(value: string): ErrorKey | undefined {
  const email = value.trim().toLowerCase()
  if (!email) return "errors.required"
  if (email.length > 254 || !EMAIL.test(email)) return "errors.invalid_email"
}

export function usernameError(value: string): ErrorKey | undefined {
  // The same accented letter can be written in two ways: the API keeps the shorter one.
  const username = value.trim().normalize("NFC")
  if (!username) return "errors.required"
  const length = lengthOf(username)
  const isVisible = !/[\p{C}\p{Z}]/u.test(username.replaceAll(" ", ""))
  if (length < 3 || length > 30 || !isVisible) return "errors.invalid_username"
}

export function newPasswordError(value: string): ErrorKey | undefined {
  if (!value) return "errors.required"
  if (lengthOf(value) < 8) return "errors.invalid_password"
}

/** When it is typed to log in, its length does not matter: the API says if it is right. */
export function passwordError(value: string): ErrorKey | undefined {
  if (!value) return "errors.required"
}

/** Counts like the API: an emoji is one character, not two. */
function lengthOf(text: string): number {
  return [...text].length
}
