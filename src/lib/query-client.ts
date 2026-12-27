import { notifyManager, QueryClient } from "@tanstack/react-query"

import { ApiError } from "@/api/client"
import { onSessionChange } from "@/api/session"

// By default, a page hears of an answer a little after what waited for it: when a setting was just
// saved, its former value would come back for a moment.
notifyManager.setScheduler(queueMicrotask)

/** Everything that comes from the API lives here, and nowhere else. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Without this, a phone without network would wait forever instead of saying so.
      networkMode: "always",
      // The line above turns this off: the message would stay once the network is back.
      refetchOnReconnect: true,
      // Asking again only helps when nothing answered.
      retry: (failures, error) =>
        failures < 1 && error instanceof ApiError && error.code === "network",
    },
    mutations: { networkMode: "always" },
  },
})

// Nobody sees what the API gave to someone else.
onSessionChange(() => queryClient.clear())
