import { readFileSync, writeFileSync } from "node:fs"

import { expect, test } from "@playwright/test"

import demo from "../design/demo.json" with { type: "json" }
import { compare } from "./compare.ts"

type Screen = {
  /** The name of its picture, which also tells its theme. */
  name: string
  path: string
  /** What to compare from top to bottom, as long as the rest of the page is not built. */
  rows?: [top: number, bottom: number]
  /** How many pixels still differ a little. The reason is written beside it. */
  faint?: number
}

const SCREENS: Screen[] = [
  // The cards come with lot 4.
  // The mockups draw the moon and the language icon a little differently.
  { name: "home-visitor-light", path: "/", rows: [0, 180], faint: 25 },
  // The bar of a member comes with lot 3.
  { name: "mobile-home-dark", path: "/", rows: [62, 160] },
]

for (const { name, path, rows, faint = 0 } of SCREENS) {
  test(name, async ({ page }) => {
    const mockup = readFileSync(`design/screens/${name}.png`)
    // A PNG file starts with its size.
    const width = mockup.readUInt32BE(16)
    const height = mockup.readUInt32BE(20)

    await page.setViewportSize({ width, height })
    await page.emulateMedia({
      colorScheme: name.endsWith("dark") ? "dark" : "light",
    })
    await page.clock.setFixedTime(demo.today)
    await page.route("http://localhost:8100/api/v1/users", (route) =>
      route.fulfill({ json: demo.users })
    )
    await page.goto(path)

    // Tries again while the page loads.
    await expect(async () => {
      const site = await page.screenshot({
        path: `.screens/${name}.png`,
        animations: "disabled",
      })
      const result = await compare(page, mockup, site, rows ?? [0, height])
      writeFileSync(`.screens/${name}-differences.png`, result.picture)
      expect(result.visible, "pixels that differ").toBe(0)
      expect(result.faint, "pixels that differ a little").toBeLessThanOrEqual(
        faint
      )
    }).toPass({ timeout: 5_000 })
  })
}
