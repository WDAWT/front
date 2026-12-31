import type { components } from "@/api/schema"

import { plainName } from "./exercise"

type DefaultImage = components["schemas"]["DefaultImageResponse"]

export function imageName(
  { name, name_en }: Pick<DefaultImage, "name" | "name_en">,
  language: string
): string {
  return language === "en" ? name_en : name
}

/**
 * Those that have every word, in any order: in their name, in either language, or in their other
 * words, such as « biotine » for the vitamin B8. Those whose name has them all come first.
 */
export function searchImages<
  Image extends Pick<DefaultImage, "name" | "name_en" | "keywords">,
>(images: Image[], query: string): Image[] {
  const words = plainName(query).split(" ")
  const has = (texts: string[]) => {
    const text = plainName(texts.join(" "))
    return words.every((word) => text.includes(word))
  }
  const isNamed = ({ name, name_en }: Image) => has([name, name_en])
  return [
    ...images.filter(isNamed),
    ...images.filter(
      (image) =>
        !isNamed(image) && has([image.name, image.name_en, ...image.keywords])
    ),
  ]
}
