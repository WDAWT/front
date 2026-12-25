import { defineConfig } from "@playwright/test"

/** Compares the site with the pictures of design/screens. Nothing needs to run before. */
export default defineConfig({
  testDir: "screens",
  forbidOnly: !!process.env.CI,
  fullyParallel: true,
  outputDir: ".screens/failures",
  use: {
    baseURL: "http://localhost:5173",
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    // The pictures were taken this way: every letter falls on the same pixels.
    launchOptions: {
      args: [
        "--font-render-hinting=none",
        "--disable-lcd-text",
        // While a page loads, Chromium draws again only the parts that changed: the curves at their
        // edges came out in two ways, from one run to the next.
        "--disable-partial-raster",
      ],
      // Chromium writes the dates of its fields in its own language, not in the `locale` above.
      env: { ...process.env, LANGUAGE: "fr" },
    },
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
})
