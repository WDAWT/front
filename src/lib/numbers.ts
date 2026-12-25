export const localeOf = (language: string) =>
  language === "fr" ? "fr-FR" : "en-US"

/** With the comma or the point of the language. The API never gives more than 3 decimals. */
export function formatNumber(
  value: number,
  language: string,
  options?: Intl.NumberFormatOptions
): string {
  return value.toLocaleString(localeOf(language), options)
}

/** The most that the API stores. */
const MOST = 9_999_999.999

/** With the comma or the point, and three decimals at most. Gives nothing for the rest. */
export function parseNumber(text: string): number | undefined {
  if (!/^(\d+([.,]\d{0,3})?|[.,]\d{1,3})$/.test(text.trim())) return undefined
  const value = Number(text.replace(",", "."))
  return value <= MOST ? value : undefined
}
