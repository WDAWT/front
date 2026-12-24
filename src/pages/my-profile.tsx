import { useMe } from "@/api/me"
import { LoadError } from "@/components/load-error"
import { PageHead } from "@/components/page-head"

/** Only a name for now: lot 5 builds this page. */
export function MyProfilePage() {
  const me = useMe()

  if (me.isError) {
    return <LoadError error={me.error} onRetry={() => void me.refetch()} />
  }
  return me.data && <PageHead title={me.data.username} />
}
