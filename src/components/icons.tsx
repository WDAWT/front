import { createLucideIcon } from "lucide-react"

// The icons of the mockups for which Lucide now has another drawing.

export const PillBottleIcon = createLucideIcon("pill-bottle", [
  [
    "path",
    {
      d: "M7 3h10v3.5L18.5 9v10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V9L7 6.5zM7 6.5h10M9 13h6",
      key: "bottle",
    },
  ],
])

export const CalendarIcon = createLucideIcon("calendar", [
  ["path", { d: "M8 2v4M16 2v4M3 10h18", key: "lines" }],
  ["rect", { width: "18", height: "18", x: "3", y: "4", rx: "2", key: "page" }],
])
