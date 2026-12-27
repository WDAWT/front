import { useQuery } from "@tanstack/react-query"

import { currentLanguage, setLanguage, type Language } from "@/lib/i18n"
import { queryClient } from "@/lib/query-client"

import { api, dataOf } from "./client"
import type { components } from "./schema"
import { isMember, useSession } from "./session"

// The e-mails that say what to buy again, and the calendar that goes with them.

export type RestockEmails = components["schemas"]["RestockEmailsResponse"]
export type MyCalendar = components["schemas"]["MyCalendarResponse"]

const RESTOCK_EMAILS_KEY = ["restock-emails"]

export function useRestockEmails() {
  return useQuery({
    queryKey: RESTOCK_EMAILS_KEY,
    queryFn: ({ signal }) =>
      dataOf(api.GET("/api/v1/users/me/restock-emails", { signal })),
    enabled: useSession() === "member",
  })
}

/** They leave without a click, so the API must know the language of the site. */
export function turnRestockEmails(enabled: boolean) {
  return edit(enabled ? { enabled, language: currentLanguage() } : { enabled })
}

export function changeThreshold(threshold_days: number) {
  return edit({ threshold_days })
}

/** The former address stops working at once. */
export async function changeCalendarAddress() {
  keep(await dataOf(api.POST("/api/v1/users/me/restock-emails/calendar-token")))
}

let lastLanguage = Promise.resolve()

/** The language of the site, and of the e-mails of the member who is logged in. */
export function chooseLanguage(language: Language): void {
  setLanguage(language)
  if (!isMember()) return
  // One at a time: the last choice is the last one that the API hears.
  lastLanguage = lastLanguage.then(async () => {
    const body = { language: currentLanguage() }
    await dataOf(api.PATCH("/api/v1/users/me/restock-emails", { body })).catch(
      // The site already speaks it, and that is what was asked. The next choice tells the API again.
      () => {}
    )
  })
}

async function edit(body: components["schemas"]["EditRestockEmailsRequest"]) {
  keep(await dataOf(api.PATCH("/api/v1/users/me/restock-emails", { body })))
}

function keep(settings: RestockEmails) {
  queryClient.setQueryData(RESTOCK_EMAILS_KEY, settings)
  // Another answer can be on its way, and be older than this one.
  void queryClient.invalidateQueries({ queryKey: RESTOCK_EMAILS_KEY })
}
