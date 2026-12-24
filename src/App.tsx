import { useEffect, useState } from "react"

import { readConfig } from "@/lib/config"

type ApiState =
  { name: "waiting" } | { name: "up"; version: string } | { name: "down" }

/** Temporary: proves that the site is deployed and reaches the API. Lot 2 replaces it. */
export function App() {
  const { apiUrl, version } = readConfig()
  const [api, setApi] = useState<ApiState>({ name: "waiting" })

  useEffect(() => {
    const controller = new AbortController()
    fetch(`${apiUrl}/health/live`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`The API answered ${response.status}`)
        const body = (await response.json()) as { version: string }
        setApi({ name: "up", version: body.version })
      })
      .catch(() => {
        if (!controller.signal.aborted) setApi({ name: "down" })
      })
    return () => controller.abort()
  }, [apiUrl])

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-6 px-4">
      <img src="/logo.svg" alt="" className="size-12" />
      <h1 className="text-3xl font-bold">What Drugs Are We Taking</h1>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 rounded-panel border bg-card p-6">
        <dt className="text-muted-foreground">Site</dt>
        <dd className="font-semibold">{version}</dd>
        <dt className="text-muted-foreground">API</dt>
        <dd className="font-semibold" role="status">
          {api.name === "waiting" && "Connexion…"}
          {api.name === "up" && api.version}
          {api.name === "down" && "Injoignable"}
        </dd>
      </dl>
    </main>
  )
}
