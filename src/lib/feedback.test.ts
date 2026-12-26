import { describe, expect, test } from "vitest"

import type { Post, Status } from "@/api/feedback"
import type { Me } from "@/api/me"
import demo from "../../design/demo.json"

import {
  descriptionError,
  frozenKey,
  rightsOn,
  statusKey,
  titleError,
  votesKey,
} from "./feedback"

const ME = demo.me as Me
const ADMIN = { ...ME, id: "someone else", roles: ["user", "admin"] } as Me
const mine = (status: Status) => ({ author: ME, status })
const theirs = (status: Status) => ({
  author: { ...ME, id: "another member" },
  status,
})

/** The names of what is allowed. */
const allowed = (rights: object) =>
  Object.entries(rights)
    .filter(([name, value]) => value && name !== "isMine")
    .map(([name]) => name)

describe("the table of the rights, in the specification", () => {
  test.each<[Status, string[]]>([
    ["pending", ["canEdit", "canDelete"]],
    ["in_progress", []],
    ["done", []],
    ["declined", ["canDelete"]],
  ])("the author of a post that is %s", (status, rights) => {
    expect(allowed(rightsOn(mine(status), ME))).toEqual(rights)
  })

  test.each<[Status, string[]]>([
    ["pending", ["canVote"]],
    ["in_progress", ["canVote"]],
    ["done", []],
    ["declined", []],
  ])("another member, on a post that is %s", (status, rights) => {
    expect(allowed(rightsOn(theirs(status), ME))).toEqual(rights)
  })

  test.each<[Status, string[]]>([
    ["pending", ["canVote", "canDelete", "canChangeStatus"]],
    ["in_progress", ["canVote", "canDelete", "canChangeStatus"]],
    ["done", ["canDelete", "canChangeStatus"]],
    ["declined", ["canDelete", "canChangeStatus"]],
  ])("an admin, on a post that is %s", (status, rights) => {
    expect(allowed(rightsOn(theirs(status), ADMIN))).toEqual(rights)
  })

  test("an admin on their own post", () => {
    const post = { author: ADMIN, status: "in_progress" } as const
    expect(allowed(rightsOn(post, ADMIN))).toEqual([
      "canDelete",
      "canChangeStatus",
    ])
  })

  test("a post without an author belongs to nobody", () => {
    const post = { author: null, status: "in_progress" } as const
    expect(rightsOn(post, ME)).toMatchObject({ isMine: false, canVote: true })
  })

  test("nothing while the member is not known yet", () => {
    expect(allowed(rightsOn(mine("pending"), undefined))).toEqual([])
  })
})

test("a status has its own word for a bug that is fixed", () => {
  expect(statusKey("done", "idea")).toBe("feedback.doneIdea")
  expect(statusKey("done", "bug")).toBe("feedback.doneBug")
  expect(statusKey("in_progress", "bug")).toBe("feedback.inProgress")
  expect(statusKey("pending", "idea")).toBe("feedback.pending")
  expect(statusKey("declined", "idea")).toBe("feedback.declined")
})

test.each<[string, Partial<Post>, boolean, string]>([
  ["not voted yet", {}, false, "feedback.askIdea"],
  ["not voted yet, a bug", { category: "bug" }, false, "feedback.askBug"],
  ["voted", { voted: true }, false, "feedback.voted"],
  ["mine", {}, true, "feedback.ownPost"],
  ["done", { status: "done", voted: true }, false, "feedback.votesClosed"],
  ["mine, declined", { status: "declined" }, true, "feedback.votesClosed"],
])("what is written under the votes: %s", (_, post, isMine, key) => {
  const usual = { status: "pending", category: "idea", voted: false } as const
  expect(votesKey({ ...usual, ...post }, isMine)).toBe(key)
})

test("its author learns why nothing changes any more", () => {
  expect(frozenKey("pending")).toBeUndefined()
  expect(frozenKey("in_progress")).toBe("feedback.frozenInProgress")
  expect(frozenKey("done")).toBe("feedback.frozenDone")
  expect(frozenKey("declined")).toBeUndefined()
})

test("a title and a description are needed", () => {
  expect(titleError(" ")).toBe("errors.title_missing")
  expect(titleError("Une idée")).toBeUndefined()
  expect(descriptionError("\n", "idea")).toBe("errors.idea_missing")
  expect(descriptionError("", "bug")).toBe("errors.bug_missing")
  expect(descriptionError("Voilà", "bug")).toBeUndefined()
})
