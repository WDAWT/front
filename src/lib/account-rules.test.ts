import { expect, test } from "vitest"

import {
  emailError,
  newPasswordError,
  passwordError,
  usernameError,
} from "./account-rules"

test.each([
  ["alice@example.com", undefined],
  ["  Alice.Martin+wdawt@Mail.Example.com ", undefined],
  ["", "errors.required"],
  ["   ", "errors.required"],
  ["alice", "errors.invalid_email"],
  ["alice@example", "errors.invalid_email"],
  ["alice@-example.com", "errors.invalid_email"],
  ["alice martin@example.com", "errors.invalid_email"],
  ["alice@example.com, bob@example.com", "errors.invalid_email"],
  [`${"a".repeat(242)}@example.com`, undefined],
  [`${"a".repeat(243)}@example.com`, "errors.invalid_email"],
])("the e-mail address %j gives %s", (email, error) => {
  expect(emailError(email)).toBe(error)
})

test.each([
  ["Zoé", undefined],
  // The same name, whose accent is a second character.
  ["Zoe\u0301", undefined],
  ["Jean Paul", undefined],
  ["🐱🐶🐭", undefined],
  ["a".repeat(30), undefined],
  ["", "errors.required"],
  ["  Al  ", "errors.invalid_username"],
  ["e\u0301a", "errors.invalid_username"],
  ["🐱🐶", "errors.invalid_username"],
  ["a".repeat(31), "errors.invalid_username"],
  ["Ali\u200bce", "errors.invalid_username"],
  ["Ali\nce", "errors.invalid_username"],
])("the username %j gives %s", (username, error) => {
  expect(usernameError(username)).toBe(error)
})

test.each([
  ["magnesium", undefined],
  ["        ", undefined],
  ["", "errors.required"],
  ["magnes", "errors.invalid_password"],
  ["🐱🐶🐱🐶", "errors.invalid_password"],
])("the new password %j gives %s", (password, error) => {
  expect(newPasswordError(password)).toBe(error)
})

test("a password typed to log in only has to be there", () => {
  expect(passwordError("")).toBe("errors.required")
  expect(passwordError("short")).toBeUndefined()
})
