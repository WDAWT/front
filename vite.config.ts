import { resolve } from "node:path"

import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vitest/config"

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": resolve(import.meta.dirname, "./src") } },
  // The API only accepts this port: never move to the next one silently.
  server: { port: 5173, strictPort: true },
  // One file, 160 kB once compressed, that browsers keep until the next version.
  build: { chunkSizeWarningLimit: 1000 },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{ts,tsx}"],
    setupFiles: "src/test-setup.ts",
    // Vitest empties the style sheets otherwise, and a test reads the names of the theme.
    css: true,
  },
})
