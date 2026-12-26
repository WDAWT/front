import type { Page } from "@playwright/test"

/** A part of a picture, in pixels. */
export type Area = [left: number, top: number, right: number, bottom: number]

export type Comparison = {
  /** How many pixels are clearly different. */
  visible: number
  /** How many are only a little different, as on the curve of an icon. */
  faint: number
  /** The site, with the first ones in red and the others in orange. */
  picture: Buffer
}

/**
 * Compares two pictures pixel by pixel, except in some areas.
 *
 * `toHaveScreenshot` ignores the edges of letters and corners: it would accept a text that is too
 * bold, or a corner that is too round.
 */
export async function compare(
  page: Page,
  mockup: Buffer,
  site: Buffer,
  leftOut: Area[]
): Promise<Comparison> {
  const sources = [mockup, site].map(
    (png) => `data:image/png;base64,${png.toString("base64")}`
  )
  const { picture, ...counts } = await page.evaluate(
    async ({ sources, leftOut }) => {
      const DIALOG = "[role=dialog], [role=alertdialog]"
      const canvas = document.createElement("canvas")
      const context = canvas.getContext("2d", { willReadFrequently: true })!
      const [mockup, site] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image()
          image.src = source
          await image.decode()
          Object.assign(canvas, { width: image.width, height: image.height })
          context.drawImage(image, 0, 0)
          return context.getImageData(0, 0, image.width, image.height)
        })
      )

      // Chromium draws the edge of a round photo in two ways, and the mockups hold both.
      const photos = [...document.images].map((photo) => {
        const { left, top, right, bottom } = photo.getBoundingClientRect()
        const area: Area = [left - 1, top - 1, right + 1, bottom + 1]
        return { area, dialog: photo.closest(DIALOG) }
      })
      // Not what a dialog holds above the photos of the page.
      const isInPhoto = (x: number, y: number) => {
        const dialog = document.elementFromPoint(x, y)?.closest(DIALOG) ?? null
        return photos.some(
          (photo) => photo.dialog === dialog && isIn([photo.area], x, y)
        )
      }
      const isIn = (areas: Area[], x: number, y: number) =>
        areas.some(
          ([left, top, right, bottom]) =>
            x >= left && x < right && y >= top && y < bottom
        )

      let visible = 0
      let faint = 0
      for (let red = 0; red < site.data.length; red += 4) {
        const gaps = [red, red + 1, red + 2].map((index) =>
          Math.abs(mockup.data[index] - site.data[index])
        )
        const gap = Math.max(...gaps)
        if (gap <= 2) continue

        const x = (red / 4) % site.width
        const y = Math.floor(red / 4 / site.width)
        if (isIn(leftOut, x, y)) continue
        if (gap <= 96 && isInPhoto(x, y)) continue
        if (gap > 32) visible++
        else faint++
        site.data.set(gap > 32 ? [255, 0, 0] : [255, 160, 0], red)
      }

      context.putImageData(site, 0, 0)
      return { visible, faint, picture: canvas.toDataURL() }
    },
    { sources, leftOut }
  )
  return { ...counts, picture: Buffer.from(picture.split(",")[1], "base64") }
}
