/** The longest sides that the API keeps (src/domain/model/image.py). */
export const PHOTO_SIDES = { supplement: 1200, avatar: 512, background: 1920 }

/**
 * Makes a photo as small as the API will store it, the right way up.
 *
 * The photos of many phones are over its limits: 5 MB and 25 megapixels. Throws when the browser
 * cannot read the file.
 */
export async function shrinkPhoto(file: File, side: number): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const photo = new Image()
    photo.src = url
    await photo.decode()

    const { naturalWidth: width, naturalHeight: height } = photo
    const scale = Math.min(1, side / Math.max(width, height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext("2d")!
    context.imageSmoothingQuality = "high"
    context.drawImage(photo, 0, 0, canvas.width, canvas.height)

    // A JPEG has no transparent part. Safari cannot write WebP, and gives a PNG instead.
    const type = file.type === "image/jpeg" ? "image/jpeg" : "image/webp"
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, 0.9)
    )
    if (!blob) throw new Error("The browser could not write the photo")
    return blob
  } finally {
    URL.revokeObjectURL(url)
  }
}
