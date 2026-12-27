import createClient from "openapi-fetch"
import { useSyncExternalStore } from "react"

import { readConfig } from "@/lib/config"

import type { components, paths } from "./schema"

type Tokens = components["schemas"]["TokensResponse"]

/** The last three say why the session ended, until the login page opens. */
type Session = "member" | "visitor" | "left" | "expired" | "deleted"

// Every tab of the browser reads the same tokens.
const STORAGE_KEY = "wdawt-session"

// Only one tab at a time changes them: the API accepts a refresh token only once.
const LOCK = "wdawt-refresh"

/** For the calls that must not renew the session: they are the ones that renew it or end it. */
const auth = createClient<paths>({
  baseUrl: readConfig().apiUrl,
  fetch: (request) => fetch(request),
})

const listeners = new Set<() => void>()
let session: Session = storedTokens() ? "member" : "visitor"

export function useSession(): Session {
  return useSyncExternalStore(onSessionChange, () => session)
}

/** For what is not a component: `useSession` follows the changes. */
export function isMember(): boolean {
  return session === "member"
}

/** Tells when someone logs in or out, in any tab. A renewal changes nothing for the site. */
export function onSessionChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Keeps the tokens that the API gives to someone who signs up or logs in. */
export function openSession(tokens: Tokens): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens))
  change("member")
}

/** Keeps the tokens that the API gives to someone who changes their password. */
export function replaceTokens(tokens: Tokens): Promise<void> {
  // Waits for a renewal in progress, which would put back tokens that are over.
  return navigator.locks.request(LOCK, () => openSession(tokens))
}

/** The account is deleted, and its tokens with it. */
export function forgetSession(): Promise<void> {
  // Waits for a renewal in progress, like someone who logs out.
  return navigator.locks.request(LOCK, () => endSession("deleted"))
}

/** Someone is about to log in: why the session ended does not matter any more. */
export function settleSession(): void {
  if (session !== "member") change("visitor")
}

export async function logOut(): Promise<void> {
  // Waits for a renewal in progress, which would open the session again.
  const tokens = await navigator.locks.request(LOCK, () => {
    const stored = storedTokens()
    endSession("left")
    return stored
  })
  if (tokens) await revoke(tokens)
}

/** Sends a request in the name of the member, if there is one. Renews the session if needed. */
export async function fetchAsMember(request: Request): Promise<Response> {
  const tokens = storedTokens()
  if (!tokens) return fetch(request)

  // The body of a request can only be sent once.
  const secondTry = request.clone()
  request.headers.set("Authorization", bearer(tokens))
  const response = await fetch(request)
  if (!(await isAccessRefused(response))) return response

  const renewed = await renew(tokens)
  if (!renewed) return response
  secondTry.headers.set("Authorization", bearer(renewed))
  return fetch(secondTry)
}

/** Gives the new tokens, or nothing when the session is over. */
async function renew(refused: Tokens): Promise<Tokens | null> {
  return navigator.locks.request(LOCK, async () => {
    const stored = storedTokens()
    // While this one was waiting, another request renewed them, or someone logged out.
    if (stored?.access_token !== refused.access_token) return stored

    const { data, response } = await exchange(refused)
    if (data) openSession(data)
    // Any other failure may not last: the session stays.
    else if (response.status === 401) endSession("expired")
    return data ?? null
  })
}

/** Tells the API that these tokens are over. Without an answer, they are only forgotten here. */
async function revoke(tokens: Tokens): Promise<void> {
  const send = (tokens: Tokens) =>
    auth.POST("/api/v1/auth/logout", {
      body: { refresh_token: tokens.refresh_token },
      headers: { Authorization: bearer(tokens) },
    })
  try {
    const { response } = await send(tokens)
    if (response.status !== 401) return
    // The API only listens to a valid access, and gives a new session with it: this ends that one.
    const { data } = await exchange(tokens)
    if (data) await send(data)
  } catch {
    // No network. The refresh token ends by itself after 30 days.
  }
}

function exchange(tokens: Tokens) {
  return auth.POST("/api/v1/auth/refresh", {
    body: { refresh_token: tokens.refresh_token },
  })
}

async function isAccessRefused(response: Response): Promise<boolean> {
  if (response.status !== 401) return false
  const body = await response
    .clone()
    .json()
    .catch(() => null)
  return body?.code === "invalid_access_token"
}

function bearer(tokens: Tokens): string {
  return `Bearer ${tokens.access_token}`
}

function storedTokens(): Tokens | null {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null")
}

function endSession(reason: "left" | "expired" | "deleted"): void {
  localStorage.removeItem(STORAGE_KEY)
  change(reason)
}

function change(next: Session): void {
  if (next === session) return
  session = next
  for (const listener of listeners) listener()
}

// Another tab logged in or out. Its own value counts, not the one stored now: when someone logs out
// and another person logs in at once, this tab must see both.
window.addEventListener("storage", ({ key, newValue }) => {
  if (key === STORAGE_KEY || key === null) {
    change(newValue ? "member" : "visitor")
  }
})
