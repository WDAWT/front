import { expect, test } from "vitest"

import { ApiError } from "@/api/client"

import { errorKey } from "./errors"

test.each([
  { error: new ApiError("username_taken"), key: "errors.username_taken" },
  { error: new ApiError("network"), key: "errors.network" },
  { error: new ApiError("a_new_code"), key: "errors.unknown" },
  { error: new ApiError("toString"), key: "errors.unknown" },
  { error: new Error("A bug"), key: "errors.unknown" },
])("shows $key for $error", ({ error, key }) => {
  expect(errorKey(error)).toBe(key)
})
