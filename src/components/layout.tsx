import { Outlet, ScrollRestoration } from "react-router"

import { NavigationBar } from "@/components/navigation-bar"

export function Layout() {
  return (
    <>
      <NavigationBar />
      <main className="mx-auto max-w-302 px-4 pt-6.5 pb-12 md:px-6 md:pt-10 md:pb-18">
        <Outlet />
      </main>
      <ScrollRestoration />
    </>
  )
}
