import { expect, test } from "vitest"

import { shopOf } from "./shop"

test.each([
  ["https://www.example.com/magnesium?from=wdawt", "example.com"],
  ["http://boutique.example", "boutique.example"],
  ["HTTPS://Shop.Example.com:8443/", "shop.example.com"],
  // The host is what counts, not what looks like one.
  ["https://amazon.com@example.com/", "example.com"],
])("%s is sold by %s", (address, shop) => {
  expect(shopOf(address)).toBe(shop)
})

test.each([
  null,
  "",
  "example.com",
  "/magnesium",
  "javascript:alert(1)//https://example.com",
  " JaVaScRiPt:alert(1)",
  "data:text/html,<script>alert(1)</script>",
  "ftp://example.com",
])("%j is not a shop", (address) => {
  expect(shopOf(address)).toBeUndefined()
})
