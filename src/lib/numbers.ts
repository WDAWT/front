/** With the comma or the point of the language. The API never gives more than 3 decimals. */
export function formatNumber(
  value: number,
  language: string,
  options?: Intl.NumberFormatOptions
): string {
  return value.toLocaleString(language === "fr" ? "fr-FR" : "en-US", options)
}
