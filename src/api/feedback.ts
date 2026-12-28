import {
  useInfiniteQuery,
  useQuery,
  type InfiniteData,
} from "@tanstack/react-query"

import { queryClient } from "@/lib/query-client"

import { api, dataOf, isNotFound } from "./client"
import type { components } from "./schema"

/** An idea or a bug. */
export type Post = components["schemas"]["FeedbackResponse"]
export type Category = Post["category"]
export type Status = Post["status"]
/** What the list shows of a category. */
export type Filter = "all" | Status | "mine"
export type Order = "votes" | "date"

type Page = components["schemas"]["FeedbackPage"]
type NewPost = components["schemas"]["CreateFeedbackRequest"]

export const FEEDBACK_KEY = ["feedback"]
const LISTS_KEY = [...FEEDBACK_KEY, "list"]
const POST_KEY = [...FEEDBACK_KEY, "post"]
const PAGE_SIZE = 20

/** The ideas, or the bugs, one page after the other. With the numbers of both. */
export function usePosts(category: Category, filter: Filter, order: Order) {
  return useInfiniteQuery({
    queryKey: [...LISTS_KEY, category, filter, order],
    queryFn: ({ pageParam: offset, signal }) =>
      dataOf(
        api.GET("/api/v1/feedback", {
          params: {
            query: {
              category,
              ...(filter === "mine" && { mine: true }),
              ...(filter !== "mine" && filter !== "all" && { status: filter }),
              sort: order,
              limit: PAGE_SIZE,
              offset,
            },
          },
          signal,
        })
      ),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.length * PAGE_SIZE
      return loaded < last.total ? loaded : undefined
    },
    // Another filter or another order does not empty the page while it loads. Another tab does.
    placeholderData: (shown, query) =>
      query?.queryKey[LISTS_KEY.length] === category ? shown : undefined,
    select: ({ pages }) => {
      const posts = pages.flatMap((page) => page.items)
      const { ideas_count, bugs_count } = pages.at(-1)!
      return {
        // A vote between two pages moves the others: one of them can come twice.
        items: [...new Map(posts.map((post) => [post.id, post])).values()],
        counts: { idea: ideas_count, bug: bugs_count },
      }
    },
  })
}

/**
 * One of them, from its address. What a list already knows of it shows at once. Nothing when it does
 * not exist any more.
 */
export function usePost(id: string | null) {
  const { data, error } = useQuery({
    enabled: id !== null,
    queryKey: [...POST_KEY, id],
    queryFn: ({ signal }) => readOpenPost(id!, signal),
    initialData: () => listedPost(id),
    // The next opening starts from the list again, which is more recent.
    gcTime: 0,
  })
  return isNotFound(error)
    ? { post: undefined, error: null, isGone: true }
    : { post: data, error, isGone: false }
}

export function readPost(id: string, signal?: AbortSignal) {
  return dataOf(
    api.GET("/api/v1/feedback/{post_id}", { params: of(id), signal })
  )
}

/** The lists under it follow: they show what was just read. */
async function readOpenPost(id: string, signal: AbortSignal) {
  try {
    const post = await readPost(id, signal)
    updateLists(id, post)
    return post
  } catch (error) {
    if (isNotFound(error) && listedPost(id)) {
      updateLists(id)
      // Their numbers count it too.
      void refreshPosts()
    }
    throw error
  }
}

/** After one was added, changed or deleted. Never fails: without an answer, they stay as they are. */
export async function refreshPosts(): Promise<void> {
  // Those that are closed are asked again when they open: they must not start with the old posts.
  queryClient.removeQueries({ queryKey: LISTS_KEY, type: "inactive" })
  await queryClient.invalidateQueries({ queryKey: LISTS_KEY })
}

/** When someone else changed something: the one that is open may not be the same any more either. */
export async function refreshFeedback(): Promise<void> {
  await Promise.all([
    refreshPosts(),
    queryClient.invalidateQueries({ queryKey: POST_KEY }),
  ])
}

export function addPost(body: NewPost) {
  return dataOf(api.POST("/api/v1/feedback", { body }))
}

/** Only yours, until an admin takes it. */
export function editPost(id: string, body: NewPost) {
  return dataOf(
    api.PATCH("/api/v1/feedback/{post_id}", { params: of(id), body })
  )
}

export function deletePost(id: string) {
  return dataOf(api.DELETE("/api/v1/feedback/{post_id}", { params: of(id) }))
}

/** Only an admin can. The reason is only for a post that is declined. */
export async function changeStatus(id: string, status: Status, reason: string) {
  const body = {
    status,
    ...(status === "declined" && { decline_reason: reason || null }),
  }
  showPost(
    await dataOf(
      api.PUT("/api/v1/feedback/{post_id}/status", { params: of(id), body })
    )
  )
}

/** The post keeps its place in the lists: it does not run away from the mouse. */
export async function vote(id: string, isFor: boolean) {
  const path = "/api/v1/feedback/{post_id}/vote"
  showPost(
    await dataOf(
      isFor
        ? api.PUT(path, { params: of(id) })
        : api.DELETE(path, { params: of(id) })
    )
  )
}

/** After an answer that holds the post, wherever it is on the page. */
function showPost(post: Post) {
  function show() {
    queryClient.setQueryData<Post>(
      [...POST_KEY, post.id],
      (open) => open && post
    )
    updateLists(post.id, post)
  }
  show()
  // What is being read was asked before this answer: it may bring the post as it was.
  const reads = queryClient
    .getQueryCache()
    .findAll({ queryKey: FEEDBACK_KEY, fetchStatus: "fetching" })
  void Promise.allSettled(reads.map(({ promise }) => promise)).then(show)
}

/** In its place, or out of them without it. */
function updateLists(id: string, post?: Post) {
  queryClient.setQueriesData<InfiniteData<Page>>(
    { queryKey: LISTS_KEY },
    (data) =>
      data && {
        ...data,
        pages: data.pages.map((page) => ({
          ...page,
          items: page.items.flatMap((each) =>
            each.id === id ? (post ?? []) : each
          ),
        })),
      }
  )
}

function listedPost(id: string | null): Post | undefined {
  return queryClient
    .getQueriesData<InfiniteData<Page>>({ queryKey: LISTS_KEY })
    .flatMap(([, data]) => data?.pages ?? [])
    .flatMap((page) => page.items)
    .find((post) => post.id === id)
}

function of(id: string) {
  return { path: { post_id: id } }
}
