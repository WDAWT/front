import type { Category, Post, Status } from "@/api/feedback"
import { isAdmin, type Me } from "@/api/me"

import type { ErrorKey } from "./errors"
import type { OpeningPage } from "./opened"

/** In the order of a choice. */
export const STATUSES = ["pending", "in_progress", "done", "declined"] as const

/** The tab of each category. */
export const PAGES = {
  idea: "/feedback",
  bug: "/feedback/bugs",
} as const satisfies Record<Category, OpeningPage>

/** What takes the focus once a post is closed. */
export const ADD_POST_ID = "add-post"
export const cardId = (id: string) => `post-${id}`

/** An idea is « Appliqué », and a bug « Corrigé ». */
export function statusKey(status: Status, category: Category) {
  if (status === "pending") return "feedback.pending"
  if (status === "in_progress") return "feedback.inProgress"
  if (status === "declined") return "feedback.declined"
  return category === "idea" ? "feedback.doneIdea" : "feedback.doneBug"
}

/** What someone can do with a post. Only decides what the site shows: the API checks it again. */
export function rightsOn(
  { author, status }: Pick<Post, "author" | "status">,
  me: Me | undefined
) {
  const isMine = me !== undefined && author?.id === me.id
  const isOpen = status === "pending" || status === "in_progress"
  return {
    isMine,
    canVote: me !== undefined && !isMine && isOpen,
    canEdit: isMine && status === "pending",
    canDelete:
      isAdmin(me) ||
      (isMine && (status === "pending" || status === "declined")),
    canChangeStatus: isAdmin(me),
  }
}

/** Under the number of votes. */
export function votesKey(
  post: Pick<Post, "status" | "category" | "voted">,
  isMine: boolean
) {
  if (post.status === "done" || post.status === "declined") {
    return "feedback.votesClosed"
  }
  if (isMine) return "feedback.ownPost"
  if (post.voted) return "feedback.voted"
  return post.category === "idea" ? "feedback.askIdea" : "feedback.askBug"
}

/** Why its author can neither edit nor delete it. */
export function frozenKey(status: Status) {
  if (status === "in_progress") return "feedback.frozenInProgress"
  if (status === "done") return "feedback.frozenDone"
}

export function titleError(value: string): ErrorKey | undefined {
  if (!value.trim()) return "errors.title_missing"
}

export function descriptionError(
  value: string,
  category: Category
): ErrorKey | undefined {
  if (value.trim()) return undefined
  return category === "idea" ? "errors.idea_missing" : "errors.bug_missing"
}
