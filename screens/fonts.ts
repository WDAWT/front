import type { Page } from "@playwright/test"

/**
 * The texts drawn, even in part, with a font of the computer. Its letters have another shape and
 * another width on the next one, so the site ships every font it needs.
 *
 * It fails when an element goes away meanwhile: call it in `toPass`.
 */
export async function textsInSystemFonts(page: Page): Promise<string[]> {
  const client = await page.context().newCDPSession(page)
  await client.send("DOM.enable")
  await client.send("CSS.enable")
  const { root } = await client.send("DOM.getDocument")
  const { nodeIds } = await client.send("DOM.querySelectorAll", {
    nodeId: root.nodeId,
    selector: "body *",
  })
  const texts = await Promise.all(
    nodeIds.map(async (nodeId) => {
      const { fonts } = await client.send("CSS.getPlatformFontsForNode", {
        nodeId,
      })
      const font = fonts.find(({ isCustomFont }) => !isCustomFont)
      if (!font) return []
      const { outerHTML } = await client.send("DOM.getOuterHTML", { nodeId })
      return [`${font.familyName}: ${outerHTML}`]
    })
  )
  await client.detach()
  return texts.flat()
}
