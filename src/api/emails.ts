import { currentLanguage } from "@/lib/i18n"
import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import { ME_KEY, refreshMe, type Me } from "./me"
import type { components } from "./schema"
import { logOut } from "./session"

// The calls that send an e-mail, and those that its link leads to.

/** The answer is the same whether an account has this address or not. */
export async function askForNewPassword(email: string) {
  const body = { email, language: currentLanguage() }
  await dataOf(api.POST("/api/v1/auth/forgotten-password", { body }))
}

/** Logs every device out, this one too: it may even hold the session of someone else. */
export async function resetPassword(token: string, new_password: string) {
  const body = { token, new_password, language: currentLanguage() }
  await dataOf(api.POST("/api/v1/auth/reset-password", { body }))
  await logOut()
}

export async function askToConfirmEmail() {
  const body = { language: currentLanguage() }
  await dataOf(api.POST("/api/v1/users/me/email-verification", { body }))
}

/** Works without a session, on any device. */
export async function confirmEmail(token: string) {
  await dataOf(api.POST("/api/v1/auth/verify-email", { body: { token } }))
  await refreshMe()
}

/** Only possible until the address is confirmed. Says if a link could be sent to the new one. */
export async function correctEmail(
  fields: Omit<components["schemas"]["CorrectEmailRequest"], "language">
): Promise<{ email: string; isLinkSent: boolean }> {
  const body = { ...fields, language: currentLanguage() }
  const { email, link_sent } = await dataOf(
    api.PUT("/api/v1/users/me/email", { body })
  )
  queryClient.setQueryData<Me>(ME_KEY, (me) => me && { ...me, email })
  return { email, isLinkSent: link_sent }
}
