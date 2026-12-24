import type { Page } from "@playwright/test"

export type Comparison = {
  /** How many pixels are clearly different. */
  visible: number
  /** How many are only a little different, as on the curve of an icon. */
  faint: number
  /** The site, with the first ones in red and the others in orange. */
  picture: Buffer
}

/**
 * Compares two pictures pixel by pixel, between two rows.
 *
 * `toHaveScreenshot` ignores the edges of letters and corners: it would accept a text that is too
 * bold, or a corner that is too round.
 */
export async function compare(
  page: Page,
  mockup: Buffer,
  site: Buffer,
  [top, bottom]: [top: number, bottom: number]
): Promise<Comparison> {
  const sources = [mockup, site].map(
    (png) => `data:image/png;base64,${png.toString("base64")}`
  )
  const { picture, ...counts } = await page.evaluate(
    async ({ sources, top, height }) => {
      const canvas = document.createElement("canvas")
      const context = canvas.getContext("2d", { willReadFrequently: true })!
      const [mockup, site] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image()
          image.src = source
          await image.decode()
          Object.assign(canvas, { width: image.width, height })
          context.drawImage(image, 0, -top)
          return context.getImageData(0, 0, image.width, height)
        })
      )

      let visible = 0
      let faint = 0
      for (let red = 0; red < site.data.length; red += 4) {
        const gaps = [red, red + 1, red + 2].map((index) =>
          Math.abs(mockup.data[index] - site.data[index])
        )
        const gap = Math.max(...gaps)
        if (gap > 32) {
          visible++
          site.data.set([255, 0, 0], red)
        } else if (gap > 2) {
          faint++
          site.data.set([255, 160, 0], red)
        }
      }

      context.putImageData(site, 0, 0)
      return { visible, faint, picture: canvas.toDataURL() }
    },
    { sources, top, height: bottom - top }
  )
  return { ...counts, picture: Buffer.from(picture.split(",")[1], "base64") }
}
