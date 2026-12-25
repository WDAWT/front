import { useTranslation } from "react-i18next"

import { useMe } from "@/api/me"
import { useLatestDietDays, useMembers } from "@/api/members"
import { useSession } from "@/api/session"
import { CreateMenu } from "@/components/create-menu"
import { LatestDays } from "@/components/latest-days"
import { MemberList } from "@/components/member-list"
import { MyDay } from "@/components/my-day"
import { PageHead } from "@/components/page-head"
import { SectionHead } from "@/components/section-head"
import { dayTitle } from "@/lib/dates"
import { useNow } from "@/lib/use-now"

const sectionClassName = "mt-9 md:mt-12"

/** Your day, then what the others share. A visitor only has the second part. */
export function HomePage() {
  const { t, i18n } = useTranslation()
  const isMember = useSession() === "member"
  const now = useNow()

  const me = useMe()
  // Yours are above: we have to know who you are first.
  const latestDays = useLatestDietDays(me.data?.id, {
    enabled: !isMember || !me.isLoading,
  })
  const hasLatestDays = latestDays.data?.length !== 0
  const members = useMembers()

  // The first part has the title of the page.
  const title = isMember ? "day" : hasLatestDays ? "latest" : "members"
  return (
    <>
      {title === "day" && (
        <>
          <PageHead title={t("home.title")} hint={dayTitle(now, i18n.language)}>
            <CreateMenu />
          </PageHead>
          <MyDay now={now} hasMeals={Boolean(me.data?.meals_count)} />
        </>
      )}
      {hasLatestDays && (
        <section className={title === "latest" ? undefined : sectionClassName}>
          {title === "latest" ? (
            <PageHead
              title={t("home.latestDaysVisitor")}
              hint={t("home.latestDaysHint")}
            />
          ) : (
            <SectionHead title={t("home.latestDays")} />
          )}
          <LatestDays query={latestDays} now={now} />
        </section>
      )}
      <section className={title === "members" ? undefined : sectionClassName}>
        {title === "members" ? (
          <PageHead title={t("members.title")} count={members.data?.total} />
        ) : (
          <SectionHead title={t("members.title")} count={members.data?.total} />
        )}
        <MemberList query={members} />
      </section>
    </>
  )
}
