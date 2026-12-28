import { ArrowUpDownIcon, PlusIcon } from "lucide-react"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { Link, useMatch } from "react-router"

import {
  usePosts,
  type Category,
  type Filter,
  type Order,
} from "@/api/feedback"
import { useMe } from "@/api/me"
import { BackLink } from "@/components/back-link"
import { OpenedPost } from "@/components/opened-post"
import { PageHead } from "@/components/page-head"
import { PageTabs } from "@/components/page-tabs"
import { PostList } from "@/components/post-list"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Segment, Segments } from "@/components/ui/segments"
import { QuietSelect } from "@/components/ui/select"
import { dayOf } from "@/lib/dates"
import { ADD_POST_ID, PAGES, STATUSES, statusKey } from "@/lib/feedback"
import { ADD_LINK } from "@/lib/opened"
import { useKept } from "@/lib/use-kept"
import { useLatest } from "@/lib/use-latest"
import { useNow } from "@/lib/use-now"

const FILTERS = ["all", ...STATUSES, "mine"] as const

/** The ideas and the bugs of the members, each in its tab. Both tabs are this same page. */
export function FeedbackPage() {
  const { t } = useTranslation()
  const category: Category = useMatch(PAGES.bug) ? "bug" : "idea"
  const today = dayOf(useNow())
  const me = useMe()

  const [order, setOrder] = useKept<Order>("order", "votes")
  // Another tab starts with all of them, and keeps the order.
  const [filter, setFilter] = useKept<Filter>("status", "all")
  const [filteredCategory, setFilteredCategory] = useState(category)
  if (filteredCategory !== category) {
    setFilteredCategory(category)
    setFilter("all")
  }

  const query = usePosts(category, filter, order)
  // The numbers stay while another list loads.
  const counts = useLatest(query.data?.counts)
  const isEmpty = counts?.[category] === 0

  return (
    <div className="mx-auto max-w-233">
      <BackLink parent="/" />
      <PageHead title={t("feedback.title")} hint={t("feedback.hint")}>
        <AddLink id={ADD_POST_ID} category={category} />
      </PageHead>
      <PageTabs
        label={t("feedback.tabs")}
        tabs={[
          {
            path: PAGES.idea,
            name: t("feedback.tabIdeas"),
            count: counts?.idea,
          },
          { path: PAGES.bug, name: t("feedback.tabBugs"), count: counts?.bug },
        ]}
      >
        {!isEmpty && (
          <QuietSelect
            icon={ArrowUpDownIcon}
            aria-label={t("feedback.sort")}
            value={order}
            onValueChange={(value) => setOrder(value as Order)}
          >
            <option value="votes">{t("feedback.byVotes")}</option>
            <option value="date">{t("feedback.byDate")}</option>
          </QuietSelect>
        )}
      </PageTabs>
      {isEmpty ? (
        <EmptyTab category={category} />
      ) : (
        <>
          <div className="-mx-4 mb-3.5 [scrollbar-width:none] overflow-x-auto px-4 md:mx-0 md:mb-4 md:px-0">
            <Segments
              aria-label={t("feedback.filter")}
              value={filter}
              onValueChange={setFilter}
              className="flex-nowrap"
            >
              {FILTERS.map((value) => (
                <Segment
                  key={value}
                  value={value}
                  className="shrink-0 whitespace-nowrap"
                >
                  {t(filterKey(value, category))}
                </Segment>
              ))}
            </Segments>
          </div>
          <PostList
            category={category}
            filter={filter}
            query={query}
            me={me}
            today={today}
          />
        </>
      )}
      <OpenedPost
        category={category}
        me={me.data}
        today={today}
        onAdded={() => setFilter("all")}
      />
    </div>
  )
}

function filterKey(filter: Filter, category: Category) {
  if (filter === "all") return "feedback.all"
  if (filter === "mine") return "feedback.mine"
  return statusKey(filter, category)
}

type AddLinkProps = { id?: string; category: Category }

function AddLink({ id, category }: AddLinkProps) {
  const { t } = useTranslation()

  return (
    <Link
      id={id}
      {...ADD_LINK}
      className={buttonVariants({ className: "max-md:w-full max-md:px-3.5" })}
    >
      <PlusIcon />
      {t(category === "idea" ? "feedback.addIdea" : "feedback.addBug")}
    </Link>
  )
}

/** Nobody has written anything there yet. */
function EmptyTab({ category }: { category: Category }) {
  const { t } = useTranslation()
  const isIdea = category === "idea"

  return (
    <Card className="grid justify-items-start gap-5">
      <div>
        <h2 className="text-xl font-strong">
          {t(isIdea ? "feedback.firstIdeaTitle" : "feedback.firstBugTitle")}
        </h2>
        <p className="mt-1.5 max-w-[56ch] text-muted-foreground">
          {t(isIdea ? "feedback.firstIdeaText" : "feedback.firstBugText")}
        </p>
      </div>
      <AddLink category={category} />
    </Card>
  )
}
