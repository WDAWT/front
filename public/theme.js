// Runs before the first paint, so that a dark page never starts light. The rest of the site
// changes the theme with src/lib/theme.ts, which must read the choice in the same way.
{
  const theme = localStorage.getItem("wdawt-theme")
  const system = matchMedia("(prefers-color-scheme: dark)")
  const dark = theme === "dark" || (theme !== "light" && system.matches)
  document.documentElement.classList.toggle("dark", dark)
}
