import { expect, test } from "vitest"

import theme from "@/index.css?raw"

import { cn } from "./utils"

/** The names that the theme gives to a kind of value, such as `--text-name`. */
function namesOf(kind: string): string[] {
  const names = theme.matchAll(new RegExp(`^  --${kind}-([a-z0-9]+):`, "gm"))
  return [...names].map((match) => match[1])
}

test("keeps every text size of the theme next to a colour", () => {
  const sizes = namesOf("text")

  expect(sizes).toContain("name")
  for (const size of sizes) {
    const classes = `text-${size} text-muted-foreground`
    expect(cn(classes)).toBe(classes)
  }
})

test.each([
  ["text", "text", "base"],
  ["font-weight", "font", "bold"],
  ["radius", "rounded", "lg"],
  ["shadow", "shadow", "none"],
])(
  "replaces every %s of the theme by the one that follows",
  (kind, prefix, last) => {
    const names = namesOf(kind).filter((name) => name !== last)

    expect(names).not.toEqual([])
    for (const name of names) {
      expect(cn(`${prefix}-${name}`, `${prefix}-${last}`)).toBe(
        `${prefix}-${last}`
      )
    }
  }
)
