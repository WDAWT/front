import { writeFileSync } from "node:fs"

import { expect, test, type Page } from "@playwright/test"

/**
 * What a phone held upright writes: a picture lying on its side, and a note that says to turn it.
 * Once turned, its left half is blue and its right half is red. The API refuses it as it is: it is
 * over 5 MB. Gives its path, because sending so much to the browser is slow.
 */
export async function takePhoto(page: Page): Promise<string> {
  const encoded = await page.evaluate(async () => {
    const canvas = new OffscreenCanvas(4000, 3000)
    const context = canvas.getContext("2d")!
    const pixels = context.createImageData(4000, 3000)
    // Some noise: photos do not compress well.
    for (let index = 0; index < pixels.data.length; index += 4) {
      const isTop = index < pixels.data.length / 2
      const noise = Math.random() * 110
      pixels.data[index] = isTop ? 255 - noise : noise
      pixels.data[index + 1] = Math.random() * 110
      pixels.data[index + 2] = isTop ? noise : 255 - noise
      pixels.data[index + 3] = 255
    }
    context.putImageData(pixels, 0, 0)
    const blob = await canvas.convertToBlob({
      type: "image/jpeg",
      quality: 1,
    })
    const reader = new FileReader()
    reader.readAsDataURL(blob)
    await new Promise((resolve) => (reader.onload = resolve))
    return (reader.result as string).split(",")[1]
  })
  const photo = Buffer.from(encoded, "base64")
  // An EXIF block with one entry: orientation (0x0112) = 6, a quarter turn to the right.
  const note = Buffer.from(
    "ffe1002245786966000049492a00080000000100120103000100000006000000" +
      "00000000",
    "hex"
  )
  const path = test.info().outputPath("IMG_0001.jpg")
  writeFileSync(
    path,
    Buffer.concat([photo.subarray(0, 2), note, photo.subarray(2)])
  )
  expect(photo.length).toBeGreaterThan(12_000_000)
  return path
}

/** The size of a photo, and the colours of its sides. */
export async function look(page: Page, photo: Buffer) {
  return page.evaluate(async (encoded) => {
    const image = new Image()
    image.src = `data:image/*;base64,${encoded}`
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    const canvas = new OffscreenCanvas(width, height)
    const context = canvas.getContext("2d")!
    context.drawImage(image, 0, 0)
    const colourAt = (x: number) => {
      const [red, , blue] = context.getImageData(x, height / 2, 1, 1).data
      return red > blue ? "red" : "blue"
    }
    const [left, right] = [width / 4, (width * 3) / 4].map(colourAt)
    return { width, height, left, right }
  }, photo.toString("base64"))
}
