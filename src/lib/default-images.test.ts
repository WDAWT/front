import { describe, expect, test } from "vitest"

import { imageName, searchImages } from "./default-images"

const WHEY = { name: "Whey", name_en: "Whey", keywords: ["protéine"] }
const PLANT = {
  name: "Protéine végétale",
  name_en: "Plant protein",
  keywords: ["protéine pois"],
}
const BIOTIN = {
  name: "Vitamine B8 (biotine)",
  name_en: "Vitamin B7 (biotin)",
  keywords: ["vitamine B7"],
}
const IRON = { name: "Fer", name_en: "Iron", keywords: [] }
const ALL = [WHEY, PLANT, BIOTIN, IRON]

test("an image has a name in each language", () => {
  expect(imageName(IRON, "fr")).toBe("Fer")
  expect(imageName(IRON, "en")).toBe("Iron")
})

describe("a search among the images", () => {
  test.each([
    ["nothing typed gives them all", "  ", ALL],
    ["without the accents and the case", "VEGETALE", [PLANT]],
    ["in either language", "iron", [IRON]],
    ["by another word for it", "vitamine b7", [BIOTIN]],
    ["whatever the order of the words", "b8 vita", [BIOTIN]],
    ["those whose name has it first", "prot", [PLANT, WHEY]],
    ["none", "xylitol", []],
  ])("%s", (_, query, found) => {
    expect(searchImages(ALL, query)).toEqual(found)
  })
})
