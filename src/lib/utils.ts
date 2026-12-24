import { createCn } from "cn/config"

/**
 * Joins class names, and keeps the last one of those that contradict each other.
 *
 * It must know every name that the theme adds to Tailwind. Otherwise, it takes `text-name` for a
 * colour, and removes it when `text-foreground` follows.
 */
export const cn = createCn({
  extend: {
    theme: {
      text: ["hint", "name", "heading", "figure", "days"],
      "font-weight": ["strong"],
      radius: ["photo", "tile", "panel", "card", "cover", "dialog"],
      shadow: ["lift"],
    },
  },
})
